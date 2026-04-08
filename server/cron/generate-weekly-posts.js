import { supabase } from "../supabase.js";

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions";
const DEEPSEEK_MODEL = "deepseek-chat";

export async function generateWeeklyPosts(targetClientId = null) {
  if (!DEEPSEEK_API_KEY) throw new Error("Missing DEEPSEEK_API_KEY");

  let query = supabase.from("clients").select("*").eq("status", "active");
  if (targetClientId) query = query.eq("id", targetClientId);
  const { data: clients, error: clientsError } = await query;

  if (clientsError) throw clientsError;
  if (!clients || clients.length === 0) return { message: "No active clients found" };

  const results = [];

  for (const client of clients) {
    try {
      const postsNeeded = client.posts_per_week || 7;

      const { data: brandProfile } = await supabase
        .from("client_brand_profiles")
        .select("*")
        .eq("client_id", client.id)
        .single();

      const { data: contentStrategy } = await supabase
        .from("client_content_strategies")
        .select("*")
        .eq("client_id", client.id)
        .single();

      const { data: topics } = await supabase
        .from("topics_queue")
        .select("*")
        .eq("client_id", client.id)
        .eq("used", false)
        .order("priority", { ascending: false })
        .limit(postsNeeded);

      const topicList = topics && topics.length > 0 ? topics.map((t) => t.topic) : [];
      const systemPrompt = buildSystemPrompt(client, brandProfile, contentStrategy);

      for (let i = 0; i < postsNeeded; i++) {
        const topic = topicList[i] || null;
        const topicQueueId = topics?.[i]?.id || null;

        const userPrompt = topic
          ? `Write a complete blog post about: "${topic}"`
          : `Generate a relevant blog post topic and write a complete blog post for a ${client.niche || "general"} business called "${client.business_name}" targeting ${(client.target_locations || []).join(", ") || "a general audience"}. Focus on keywords: ${(client.target_keywords || []).join(", ") || "relevant industry terms"}.`;

        const aiResponse = await fetch(DEEPSEEK_API_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: DEEPSEEK_MODEL,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            tools: [
              {
                type: "function",
                function: {
                  name: "create_blog_post",
                  description: "Create a complete SEO-optimized blog post",
                  parameters: {
                    type: "object",
                    properties: {
                      title: { type: "string", description: "Blog post title, compelling and SEO-friendly" },
                      slug: { type: "string", description: "URL-friendly slug derived from title" },
                      meta_title: { type: "string", description: "SEO meta title, max 60 chars" },
                      meta_description: { type: "string", description: "SEO meta description, max 160 chars" },
                      excerpt: { type: "string", description: "Short excerpt/summary, 1-2 sentences" },
                      body: { type: "string", description: "Full blog post body in HTML with headings, paragraphs, lists" },
                      faq_section: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            question: { type: "string" },
                            answer: { type: "string" },
                          },
                          required: ["question", "answer"],
                        },
                        description: "3-5 FAQ items related to the post",
                      },
                      cta_section: { type: "string", description: "Call-to-action paragraph" },
                      categories: { type: "array", items: { type: "string" }, description: "1-3 relevant categories" },
                      tags: { type: "array", items: { type: "string" }, description: "3-8 relevant tags" },
                      featured_image_prompt: { type: "string", description: "Prompt to generate a featured image" },
                    },
                    required: ["title", "slug", "meta_title", "meta_description", "excerpt", "body", "faq_section", "cta_section", "categories", "tags"],
                  },
                },
              },
            ],
            tool_choice: { type: "function", function: { name: "create_blog_post" } },
          }),
        });

        if (!aiResponse.ok) {
          const errText = await aiResponse.text();
          console.error(`AI error for client ${client.id}:`, aiResponse.status, errText);
          continue;
        }

        const aiData = await aiResponse.json();
        const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
        if (!toolCall) {
          console.error(`No tool call in AI response for client ${client.id}`);
          continue;
        }

        let postData;
        try {
          postData = JSON.parse(toolCall.function.arguments);
        } catch {
          console.error(`Failed to parse AI response for client ${client.id}`);
          continue;
        }

        // Fetch a free stock photo from Unsplash
        let featuredImageUrl = null;
        try {
          const searchQuery = postData.title || topic || client.niche || "blog";
          const unsplashKey = process.env.UNSPLASH_ACCESS_KEY;
          if (unsplashKey) {
            const unsplashRes = await fetch(
              `https://api.unsplash.com/photos/random?query=${encodeURIComponent(searchQuery)}&orientation=landscape&content_filter=high`,
              { headers: { Authorization: `Client-ID ${unsplashKey}` } }
            );
            if (unsplashRes.ok) {
              const photo = await unsplashRes.json();
              featuredImageUrl = `${photo.urls?.regular}&utm_source=blogengine&utm_medium=referral`;
            }
          }
          if (!featuredImageUrl) {
            featuredImageUrl = `https://source.unsplash.com/1200x630/?${encodeURIComponent(searchQuery)}`;
          }
        } catch (imgErr) {
          console.error("Failed to fetch stock photo:", imgErr);
          featuredImageUrl = `https://source.unsplash.com/1200x630/?${encodeURIComponent(topic || client.niche || "blog")}`;
        }

        const scheduledAt = calculateScheduledTime(client, i);
        const postStatus = client.auto_approve ? "approved" : "pending_approval";

        const { error: insertError } = await supabase.from("blog_posts").insert({
          client_id: client.id,
          title: postData.title,
          slug: postData.slug,
          meta_title: postData.meta_title,
          meta_description: postData.meta_description,
          excerpt: postData.excerpt,
          body: postData.body,
          faq_section: postData.faq_section,
          cta_section: postData.cta_section,
          categories: postData.categories,
          tags: postData.tags,
          featured_image_prompt: postData.featured_image_prompt || null,
          featured_image_url: featuredImageUrl,
          status: postStatus,
          approval_status: client.auto_approve ? "approved" : "pending",
          scheduled_at: scheduledAt,
        });

        if (insertError) {
          console.error(`Insert error for client ${client.id}:`, insertError);
          continue;
        }

        if (topicQueueId) {
          await supabase.from("topics_queue").update({ used: true }).eq("id", topicQueueId);
        }
      }

      results.push({ client_id: client.id, business_name: client.business_name, posts_generated: postsNeeded });
    } catch (clientError) {
      console.error(`Error processing client ${client.id}:`, clientError);
      results.push({ client_id: client.id, error: String(clientError) });
    }
  }

  return { success: true, results };
}

function buildSystemPrompt(client, brandProfile, contentStrategy) {
  const bp = brandProfile || {};
  const cs = contentStrategy || {};

  let prompt = `You are an expert SEO blog content writer. You write blog posts for "${client.business_name}"`;
  if (client.niche) prompt += `, a business in the ${client.niche} industry`;
  prompt += ".\n\n";

  if (bp.brand_voice_instructions) prompt += `Brand Voice: ${bp.brand_voice_instructions}\n`;
  if (bp.tone_of_voice) prompt += `Tone: ${bp.tone_of_voice}\n`;
  if (bp.writing_style) prompt += `Writing Style: ${bp.writing_style}\n`;
  if (bp.reading_level) prompt += `Reading Level: ${bp.reading_level}\n`;
  if (bp.point_of_view) prompt += `Point of View: ${bp.point_of_view}\n`;
  if (bp.audience_persona) prompt += `Target Audience: ${bp.audience_persona}\n`;
  if (bp.author_persona) prompt += `Author Persona: ${bp.author_persona}\n`;
  if (bp.cta_style) prompt += `CTA Style: ${bp.cta_style}\n`;
  if (bp.seo_intensity) prompt += `SEO Intensity: ${bp.seo_intensity}\n`;
  if (bp.formatting_prefs) prompt += `Formatting: ${bp.formatting_prefs}\n`;
  if (bp.desired_article_length) prompt += `Target Length: ~${bp.desired_article_length} words\n`;
  if (bp.words_to_use?.length) prompt += `Words to use frequently: ${bp.words_to_use.join(", ")}\n`;
  if (bp.words_to_avoid?.length) prompt += `Words to avoid: ${bp.words_to_avoid.join(", ")}\n`;
  if (bp.eeat_notes) prompt += `E-E-A-T Notes: ${bp.eeat_notes}\n`;
  if (bp.compliance_notes) prompt += `Compliance: ${bp.compliance_notes}\n`;
  if (bp.location_relevance) prompt += `Location Relevance: ${bp.location_relevance}\n`;
  if (bp.competitor_notes) prompt += `Competitor Notes: ${bp.competitor_notes}\n`;

  if (client.target_locations?.length) prompt += `\nTarget Locations: ${client.target_locations.join(", ")}\n`;
  if (client.target_keywords?.length) prompt += `Target Keywords: ${client.target_keywords.join(", ")}\n`;
  if (client.target_services?.length) prompt += `Target Services: ${client.target_services.join(", ")}\n`;

  if (cs.content_pillars?.length) prompt += `\nContent Pillars: ${cs.content_pillars.join(", ")}\n`;
  if (cs.primary_categories?.length) prompt += `Primary Categories: ${cs.primary_categories.join(", ")}\n`;
  if (cs.excluded_topics?.length) prompt += `Excluded Topics: ${cs.excluded_topics.join(", ")}\n`;

  prompt += `\nWrite the blog post body in clean HTML with proper h2/h3 headings, paragraphs, and lists where appropriate.`;
  if (bp.faq_preference !== false) prompt += ` Include a FAQ section.`;

  return prompt;
}

function calculateScheduledTime(client, index) {
  const now = new Date();
  const startDay = new Date(now);
  startDay.setUTCDate(startDay.getUTCDate() + 1);

  const postsPerWeek = client.posts_per_week || 7;
  const daySpacing = Math.floor(7 / postsPerWeek);

  const scheduledDate = new Date(startDay);
  scheduledDate.setUTCDate(scheduledDate.getUTCDate() + index * Math.max(daySpacing, 1));

  const publishTime = client.preferred_publish_time || "09:00:00";
  const [hours, minutes] = publishTime.split(":").map(Number);
  scheduledDate.setUTCHours(hours || 9, minutes || 0, 0, 0);

  return scheduledDate.toISOString();
}
