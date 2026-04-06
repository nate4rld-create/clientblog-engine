import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Find approved or scheduled posts that are due
    const { data: posts, error: postsError } = await supabase
      .from("blog_posts")
      .select("*, clients(*)")
      .in("status", ["approved", "scheduled"])
      .lte("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(50);

    if (postsError) throw postsError;
    if (!posts || posts.length === 0) {
      return new Response(JSON.stringify({ message: "No posts due for publishing" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results: any[] = [];

    for (const post of posts) {
      try {
        // Update status to publishing
        await supabase.from("blog_posts").update({ status: "publishing" }).eq("id", post.id);

        // Get the client's integration
        const { data: integrations } = await supabase
          .from("client_integrations")
          .select("*")
          .eq("client_id", post.client_id)
          .eq("connection_status", "connected")
          .limit(1);

        const integration = integrations?.[0];

        let publishResult: { success: boolean; url?: string; platformPostId?: string; error?: string };

        if (!integration) {
          // No integration configured - mark as published (manual mode)
          publishResult = { success: true, url: null as any };
        } else {
          publishResult = await publishToplatform(integration, post);
        }

        if (publishResult.success) {
          await supabase.from("blog_posts").update({
            status: "published",
            published_at: new Date().toISOString(),
            published_url: publishResult.url || null,
            platform_post_id: publishResult.platformPostId || null,
          }).eq("id", post.id);

          // Log success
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

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("auto-publish error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function publishToplatform(
  integration: any,
  post: any
): Promise<{ success: boolean; url?: string; platformPostId?: string; error?: string }> {
  const platform = integration.platform;

  try {
    switch (platform) {
      case "wordpress":
        return await publishToWordPress(integration, post);
      case "webflow":
        return await publishToWebflow(integration, post);
      case "rest_api":
        return await publishToRestApi(integration, post);
      case "lovable":
        return await publishToLovable(integration, post);
      case "manual":
        return { success: true };
      default:
        return { success: false, error: `Unsupported platform: ${platform}` };
    }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function publishToWordPress(integration: any, post: any): Promise<any> {
  const credentials = integration.encrypted_credentials || {};
  const siteUrl = integration.site_url;

  if (!siteUrl || !credentials.username || !credentials.app_password) {
    return { success: false, error: "WordPress credentials not configured" };
  }

  const wpApiUrl = `${siteUrl.replace(/\/$/, "")}/wp-json/wp/v2/posts`;
  const auth = btoa(`${credentials.username}:${credentials.app_password}`);

  const wpPost = {
    title: post.title,
    content: post.body || "",
    excerpt: post.excerpt || "",
    status: "publish",
    slug: post.slug || undefined,
    meta: {
      _yoast_wpseo_title: post.meta_title || "",
      _yoast_wpseo_metadesc: post.meta_description || "",
    },
  };

  const response = await fetch(wpApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify(wpPost),
  });

  if (!response.ok) {
    const errorText = await response.text();
    return { success: false, error: `WordPress API error ${response.status}: ${errorText}` };
  }

  const result = await response.json();
  return { success: true, url: result.link, platformPostId: String(result.id) };
}

async function publishToWebflow(integration: any, post: any): Promise<any> {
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

async function publishToRestApi(integration: any, post: any): Promise<any> {
  const endpoint = integration.api_endpoint;
  const credentials = integration.encrypted_credentials || {};

  if (!endpoint) {
    return { success: false, error: "REST API endpoint not configured" };
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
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

async function publishToLovable(integration: any, post: any): Promise<any> {
  const endpoint = integration.api_endpoint;
  const credentials = integration.encrypted_credentials || {};

  if (!endpoint) {
    return { success: false, error: "Lovable API endpoint not configured" };
  }

  if (!credentials.token) {
    return { success: false, error: "Lovable API key not configured" };
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": credentials.token,
    },
    body: JSON.stringify({
      title: post.title,
      content: post.body || "",
      description: post.excerpt || post.meta_description || "",
      category: post.categories?.[0] || "",
      author: post.clients?.business_name || "",
      slug: post.slug || undefined,
      date: new Date().toISOString().split("T")[0],
      published: true,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    return { success: false, error: `Lovable API error ${response.status}: ${errorText}` };
  }

  const result = await response.json();
  return {
    success: true,
    url: result.url || integration.site_url || undefined,
    platformPostId: result.id || result.slug || undefined,
  };
}
