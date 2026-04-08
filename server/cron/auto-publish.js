import { supabase } from "../supabase.js";

export async function autoPublish() {
  const { data: posts, error: postsError } = await supabase
    .from("blog_posts")
    .select("*, clients(*)")
    .in("status", ["approved", "scheduled"])
    .lte("scheduled_at", new Date().toISOString())
    .order("scheduled_at", { ascending: true })
    .limit(50);

  if (postsError) throw postsError;
  if (!posts || posts.length === 0) return { message: "No posts due for publishing" };

  const results = [];

  for (const post of posts) {
    try {
      await supabase.from("blog_posts").update({ status: "publishing" }).eq("id", post.id);

      const { data: integrations } = await supabase
        .from("client_integrations")
        .select("*")
        .eq("client_id", post.client_id)
        .eq("connection_status", "connected")
        .limit(1);

      const integration = integrations?.[0];
      let publishResult;

      if (!integration) {
        publishResult = { success: true };
      } else {
        publishResult = await publishToPlatform(integration, post);
      }

      if (publishResult.success) {
        await supabase
          .from("blog_posts")
          .update({
            status: "published",
            published_at: new Date().toISOString(),
            published_url: publishResult.url || null,
            platform_post_id: publishResult.platformPostId || null,
          })
          .eq("id", post.id);

        await supabase.from("publish_logs").insert({
          blog_post_id: post.id,
          client_id: post.client_id,
          action: "publish",
          status: "success",
          response_data: { url: publishResult.url },
        });

        results.push({ post_id: post.id, status: "published" });
      } else {
        await supabase.from("blog_posts").update({ status: "failed" }).eq("id", post.id);

        await supabase.from("publish_logs").insert({
          blog_post_id: post.id,
          client_id: post.client_id,
          action: "publish",
          status: "failed",
          error_message: publishResult.error,
        });

        results.push({ post_id: post.id, status: "failed", error: publishResult.error });
      }
    } catch (postError) {
      console.error(`Error publishing post ${post.id}:`, postError);
      await supabase.from("blog_posts").update({ status: "failed" }).eq("id", post.id);
      await supabase.from("publish_logs").insert({
        blog_post_id: post.id,
        client_id: post.client_id,
        action: "publish",
        status: "failed",
        error_message: String(postError),
      });
      results.push({ post_id: post.id, status: "failed", error: String(postError) });
    }
  }

  return { success: true, results };
}

async function publishToPlatform(integration, post) {
  try {
    switch (integration.platform) {
      case "wordpress":
        return await publishToWordPress(integration, post);
      case "webflow":
        return await publishToWebflow(integration, post);
      case "rest_api":
        return await publishToRestApi(integration, post);
      case "manual":
        return { success: true };
      default:
        return { success: false, error: `Unsupported platform: ${integration.platform}` };
    }
  } catch (e) {
    return { success: false, error: e.message || String(e) };
  }
}

async function publishToWordPress(integration, post) {
  const credentials = integration.encrypted_credentials || {};
  const siteUrl = integration.site_url;

  if (!siteUrl || !credentials.username || !credentials.app_password) {
    return { success: false, error: "WordPress credentials not configured" };
  }

  const wpApiUrl = `${siteUrl.replace(/\/$/, "")}/wp-json/wp/v2/posts`;
  const auth = Buffer.from(`${credentials.username}:${credentials.app_password}`).toString("base64");

  const response = await fetch(wpApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      title: post.title,
      content: post.body || "",
      excerpt: post.excerpt || "",
      status: "publish",
      slug: post.slug || undefined,
      meta: {
        _yoast_wpseo_title: post.meta_title || "",
        _yoast_wpseo_metadesc: post.meta_description || "",
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    return { success: false, error: `WordPress API error ${response.status}: ${errorText}` };
  }

  const result = await response.json();
  return { success: true, url: result.link, platformPostId: String(result.id) };
}

async function publishToWebflow(integration, post) {
  const credentials = integration.encrypted_credentials || {};
  const collectionId = integration.collection_id;

  if (!credentials.api_token || !collectionId) {
    return { success: false, error: "Webflow credentials not configured" };
  }

  const response = await fetch(`https://api.webflow.com/v2/collections/${collectionId}/items`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${credentials.api_token}`,
    },
    body: JSON.stringify({
      isArchived: false,
      isDraft: false,
      fieldData: {
        name: post.title,
        slug: post.slug || post.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        "post-body": post.body || "",
        "post-summary": post.excerpt || "",
        "meta-title": post.meta_title || post.title,
        "meta-description": post.meta_description || "",
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    return { success: false, error: `Webflow API error ${response.status}: ${errorText}` };
  }

  const result = await response.json();
  return { success: true, platformPostId: result.id };
}

async function publishToRestApi(integration, post) {
  const endpoint = integration.api_endpoint;
  const credentials = integration.encrypted_credentials || {};

  if (!endpoint) {
    return { success: false, error: "REST API endpoint not configured" };
  }

  const headers = { "Content-Type": "application/json" };
  if (credentials.api_key) {
    headers["Authorization"] = `Bearer ${credentials.api_key}`;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: post.title,
      slug: post.slug,
      body: post.body,
      excerpt: post.excerpt,
      meta_title: post.meta_title,
      meta_description: post.meta_description,
      categories: post.categories,
      tags: post.tags,
      faq_section: post.faq_section,
      cta_section: post.cta_section,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    return { success: false, error: `REST API error ${response.status}: ${errorText}` };
  }

  const result = await response.json();
  return { success: true, url: result.url, platformPostId: result.id };
}
