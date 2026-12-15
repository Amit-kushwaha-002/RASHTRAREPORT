import { Article } from '../models/Article.js';
import { env } from '../config/env.js';
import { stripHtml } from '../utils/sanitize.js';

function buildRetrievalContext(articles) {
  return articles
    .map((a, idx) => {
      const bodyExcerpt = stripHtml(a.content || '').slice(0, 900);
      const explainParts = [
        a.explanation?.whatHappened && `What happened: ${a.explanation.whatHappened}`,
        a.explanation?.whyItHappened && `Why it happened: ${a.explanation.whyItHappened}`,
        a.explanation?.whyItMatters && `Why it matters: ${a.explanation.whyItMatters}`,
        a.explanation?.whoIsAffected && `Who is affected: ${a.explanation.whoIsAffected}`,
        a.explanation?.whatNext && `What next: ${a.explanation.whatNext}`,
      ]
        .filter(Boolean)
        .join('\n');

      return [
        `[Source ${idx + 1}] Title: ${a.title}`,
        `Slug: /article/${a.slug}`,
        `Category: ${a.category?.name || 'General'} | Published: ${a.publishedAt ? new Date(a.publishedAt).toISOString().split('T')[0] : 'N/A'}`,
        `Summary: ${a.summary}`,
        a.whyItMatters ? `Why It Matters: ${a.whyItMatters}` : '',
        explainParts,
        `Excerpt: ${bodyExcerpt}`,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n---\n\n');
}

function buildFallbackGroundedAnswer(question, articles, language) {
  const isHi = language === 'hi';
  if (articles.length === 0) {
    return {
      mode: 'grounded-fallback',
      aiGenerated: false,
      label: isHi
        ? 'ग्राउंडेड न्यूज़ रूम खोज (कोई लाइव AI कुंजी कॉन्फ़िगर नहीं)'
        : 'Grounded Newsroom Retrieval (No live AI API key configured)',
      answer: isHi
        ? 'RASHTRAREPORT के प्रकाशित आर्काइव में आपके प्रश्न से संबंधित कोई सत्यापित रिपोर्ट नहीं मिली। कृपया किसी अन्य विषय या कीवर्ड के साथ पुनः प्रयास करें।'
        : 'No published reports in the RASHTRAREPORT archive matched your query. Try asking about India policy, economy, technology, Madhya Pradesh, science, or a specific published story.',
      sources: [],
      disclaimer: isHi
        ? 'केवल प्रकाशित RASHTRAREPORT रिपोर्टों पर आधारित। कोई बाहरी तथ्य नहीं जोड़े गए हैं।'
        : 'Grounded strictly in published RASHTRAREPORT articles. No unverified facts have been generated.',
    };
  }

  const lead = articles[0];
  const bullets = articles.slice(0, 3).map((a) => {
    const detail = a.explanation?.whatHappened || a.summary;
    return `• ${a.title}: ${detail}`;
  });

  const whySection = lead.whyItMatters || lead.explanation?.whyItMatters;
  const nextSection = lead.explanation?.whatNext;

  const lines = [
    isHi
      ? `"${question}" के लिए RASHTRAREPORT की प्रकाशित रिपोर्टों से मुख्य निष्कर्ष:`
      : `Based on published RASHTRAREPORT coverage for "${question}":`,
    '',
    ...bullets,
  ];

  if (whySection) {
    lines.push('', isHi ? `महत्व: ${whySection}` : `Why it matters: ${whySection}`);
  }
  if (nextSection) {
    lines.push('', isHi ? `आगे क्या: ${nextSection}` : `What happens next: ${nextSection}`);
  }

  return {
    mode: 'grounded-fallback',
    aiGenerated: false,
    label: isHi
      ? 'ग्राउंडेड न्यूज़ रूम सारांश (डेमोस्टेशन मोड — GEMINI_API_KEY कॉन्फ़िगर नहीं)'
      : 'Grounded Newsroom Synthesis (Demonstration Mode — GEMINI_API_KEY not configured)',
    answer: lines.join('\n'),
    sources: articles.map((a) => ({
      title: a.title,
      slug: a.slug,
      category: a.category?.name || 'News',
      publishedAt: a.publishedAt,
    })),
    disclaimer: isHi
      ? 'यह उत्तर केवल नीचे दिए गए प्रकाशित RASHTRAREPORT स्रोतों से संकलित है।'
      : 'This synthesis is compiled strictly from the published RASHTRAREPORT articles cited below.',
  };
}

export async function answerNewsQuestion({ question, articleSlug, language = 'en' }) {
  let articles = [];

  if (articleSlug) {
    const exact = await Article.findOne({ slug: articleSlug.toLowerCase(), status: 'published' })
      .populate('category', 'name slug')
      .lean();
    if (exact) articles.push(exact);
  }

  // Extract meaningful search terms from question
  const terms = question
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .slice(0, 6);

  if (terms.length > 0 && articles.length < 4) {
    const regex = new RegExp(terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');
    const matched = await Article.find({
      status: 'published',
      ...(articleSlug ? { slug: { $ne: articleSlug.toLowerCase() } } : {}),
      $or: [{ title: regex }, { summary: regex }, { tags: regex }],
    })
      .populate('category', 'name slug')
      .sort({ publishedAt: -1 })
      .limit(4 - articles.length)
      .lean();

    articles = [...articles, ...matched];
  }

  if (articles.length === 0) {
    articles = await Article.find({ status: 'published', language })
      .populate('category', 'name slug')
      .sort({ publishedAt: -1 })
      .limit(3)
      .lean();
  }

  if (!env.geminiApiKey) {
    return buildFallbackGroundedAnswer(question, articles, language);
  }

  const contextText = buildRetrievalContext(articles);
  const systemInstruction = [
    'You are Ask Rashtra AI, a grounded journalism assistant for RASHTRAREPORT.',
    'Answer ONLY using facts present in the provided RASHTRAREPORT published articles.',
    'If the articles do not contain the answer, state clearly what is missing without guessing.',
    'Never invent statistics, quotes, dates, or external citations.',
    `Respond in ${language === 'hi' ? 'Hindi (Devanagari)' : 'English'}. Keep the response clear, concise, and structured.`,
  ].join(' ');

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      env.geminiModel
    )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `${systemInstruction}\n\nRetrieved Articles:\n${contextText}\n\nReader Question: ${question}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 700,
        },
      }),
    });

    if (!response.ok) {
      return buildFallbackGroundedAnswer(question, articles, language);
    }

    const json = await response.json();
    const answerText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!answerText) {
      return buildFallbackGroundedAnswer(question, articles, language);
    }

    return {
      mode: 'gemini',
      aiGenerated: true,
      label:
        language === 'hi'
          ? 'AI-जनित व्याख्या (RASHTRAREPORT की प्रकाशित रिपोर्टों पर आधारित)'
          : 'AI-Generated Explanation (Grounded in published RASHTRAREPORT reporting)',
      answer: answerText,
      sources: articles.map((a) => ({
        title: a.title,
        slug: a.slug,
        category: a.category?.name || 'News',
        publishedAt: a.publishedAt,
      })),
      disclaimer:
        language === 'hi'
          ? 'AI द्वारा संकलित सारांश। कृपया पूर्ण संदर्भ के लिए नीचे दिए गए मूल लेख पढ़ें।'
          : 'AI-synthesized explanation grounded in retrieved RASHTRAREPORT articles. Always verify details in the linked source reports.',
    };
  } catch {
    return buildFallbackGroundedAnswer(question, articles, language);
  }
}
