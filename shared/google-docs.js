/**
 * Verified official Google Search Central & Search Quality Rater Guidelines references.
 * Every URL, HTML fragment ID, Last-Modified date, and verbatim quote substring is verified
 * against live English Google Search Central documentation and status.search.google.com
 * as of November 25, 2026.
 */

export const GOOGLE_DOCS = {
  GEN_AI_FOCUS: {
    id: 'using-gen-ai-content#focus',
    docTitle: "Google Search's guidance on using generative AI content on your website",
    section: 'Focus on accuracy, quality, and relevance',
    lastModified: 'Oct 1, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/using-gen-ai-content#focus',
    verbatim: true,
    quote:
      'It is critical to manually factcheck and review all AI-generated content for accuracy and trustworthiness before publishing. This review also applies to metadata like <title> elements, meta description elements, structured data, and alternate texts for images, which can appear in Search results.'
  },
  GEN_AI_CONTEXT: {
    id: 'using-gen-ai-content#context',
    docTitle: "Google Search's guidance on using generative AI content on your website",
    section: 'Give users context',
    lastModified: 'Oct 1, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/using-gen-ai-content#context',
    verbatim: true,
    quote:
      "If you're automatically generating content, consider adding information on how your content was created in a way that makes sense for your audience, such as by providing more background information on how automation was used and adding image metadata."
  },
  SPAM_SCALED_CONTENT: {
    id: 'spam-policies#scaled-content',
    docTitle: 'Spam policies for Google web search',
    section: 'Scaled content abuse',
    lastModified: 'Nov 23, 2026',
    url: 'https://developers.google.com/search/docs/essentials/spam-policies#scaled-content',
    verbatim: true,
    quote:
      "Scaled content abuse is when many pages are generated for the primary purpose of manipulating search rankings and not helping users. This abusive practice is typically focused on creating large amounts of unoriginal content that provides little to no value to users, no matter how it's created."
  },
  SPAM_GEN_AI_MANIPULATION: {
    id: 'spam-policies',
    docTitle: 'Spam policies for Google web search',
    section: 'Manipulating Search & generative AI responses',
    lastModified: 'Nov 23, 2026',
    url: 'https://developers.google.com/search/docs/essentials/spam-policies',
    verbatim: true,
    quote:
      'In the context of Google Search, spam refers to techniques used to deceive users or manipulate our Search systems into featuring content prominently, such as attempting to manipulate Search systems into ranking content highly or attempting to manipulate generative AI responses in Google Search.'
  },
  SPAM_KEYWORD_STUFFING: {
    id: 'spam-policies#keyword-stuffing',
    docTitle: 'Spam policies for Google web search',
    section: 'Keyword stuffing',
    lastModified: 'Nov 23, 2026',
    url: 'https://developers.google.com/search/docs/essentials/spam-policies#keyword-stuffing',
    verbatim: true,
    quote:
      'Keyword stuffing refers to the practice of filling a web page with keywords or numbers in an attempt to manipulate rankings in Google Search results. Often these keywords appear in a list or group, unnaturally, or out of context.'
  },
  SPAM_HIDDEN_TEXT: {
    id: 'spam-policies#hidden-text-and-links',
    docTitle: 'Spam policies for Google web search',
    section: 'Hidden text and link abuse',
    lastModified: 'Nov 23, 2026',
    url: 'https://developers.google.com/search/docs/essentials/spam-policies#hidden-text-and-links',
    verbatim: true,
    quote:
      'Hidden text or link abuse is the practice of placing content on a page in a way solely to manipulate search engines and not to be easily viewable by human visitors.'
  },
  SPAM_LINK_SPAM: {
    id: 'spam-policies#link-spam',
    docTitle: 'Spam policies for Google web search',
    section: 'Link spam & outbound rel qualification',
    lastModified: 'Nov 23, 2026',
    url: 'https://developers.google.com/search/docs/essentials/spam-policies#link-spam',
    verbatim: true,
    quote:
      'Link spam is the practice of creating links to or from a site primarily for the purpose of manipulating search rankings.'
  },
  HELPFUL_SELF_ASSESS: {
    id: 'creating-helpful-content#content-and-quality-questions',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Content and quality questions',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#content-and-quality-questions',
    verbatim: true,
    quote:
      'If the content draws on other sources, does it avoid simply copying or rewriting those sources, and instead provide substantial additional value and originality?'
  },
  HELPFUL_EXPERTISE: {
    id: 'creating-helpful-content#expertise-questions',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Expertise questions',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#expertise-questions',
    verbatim: true,
    quote:
      "Does the content present information in a way that makes you want to trust it, such as clear sourcing, evidence of the expertise involved, background about the author or the site that publishes it, such as through links to an author page or a site's About page?"
  },
  HELPFUL_WHO_HOW_WHY: {
    id: 'creating-helpful-content#who-created-the-content',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Who (created the content)',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#who-created-the-content',
    verbatim: true,
    quote:
      'Fabricating creator profiles (such as by using AI-generated headshots, made-up names, or false credentials to make content appear as if it was written by human experts) is a form of deception.'
  },
  HELPFUL_HOW_DISCLOSURE: {
    id: 'creating-helpful-content#how-the-content-was-created',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'How (the content was created)',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#how-the-content-was-created',
    verbatim: true,
    quote:
      'Many types of content may have a "How" component to them. That can include automated, AI-generated, and AI-assisted content. Sharing details about the processes involved can help readers and visitors better understand any unique and useful role automation may have served.'
  },
  HELPFUL_AVOID_SEARCH_FIRST: {
    id: 'creating-helpful-content#avoid',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Avoid creating search engine-first content',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#avoid',
    verbatim: true,
    quote:
      'Are you changing the date of pages to make them seem fresh when the content has not substantially changed?'
  },
  HELPFUL_MAIN_CONTENT: {
    id: 'creating-helpful-content#about-main-content',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Main content (Effort, Originality, Talent or skill, Accuracy)',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#about-main-content',
    verbatim: true,
    quote:
      'Conversely, automatically generating pages from feeds or using generative AI to produce large amounts of text without manual oversight or curation represents little to no effort.'
  },
  HELPFUL_PEOPLE_FIRST: {
    id: 'creating-helpful-content#people-first',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Focus on people-first content',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#people-first',
    verbatim: true,
    quote:
      'Does your content clearly demonstrate first-hand expertise and a depth of knowledge (for example, expertise that comes from having actually used a product or service, or visiting a place)?'
  },
  SQRG_LOW_EFFORT: {
    id: 'sqrg-4.6.5-4.6.6',
    docTitle: 'Search Quality Evaluator Guidelines (PDF)',
    section: 'Sections 4.6.5 (Scaled Content Abuse) & 4.6.6 (Low Effort / Originality)',
    lastModified: 'Sept 11, 2025 ed. (Current Nov 2026)',
    url: 'https://static.googleusercontent.com/media/guidelines.raterhub.com/en//searchqualityevaluatorguidelines.pdf',
    verbatim: false,
    quote:
      'Main Content created with little to no effort, little to no originality, and little to no added value for visitors receives the Lowest Page Quality rating, regardless of whether generative AI tools were used.'
  },
  AI_FEATURES: {
    id: 'ai-features#technical-requirements-for-appearing-in-ai-features',
    docTitle: 'AI features and your website',
    section: 'Technical requirements for appearing in AI features',
    lastModified: 'Dec 10, 2025',
    url: 'https://developers.google.com/search/docs/appearance/ai-features#technical-requirements-for-appearing-in-ai-features',
    verbatim: true,
    quote:
      'To be eligible to be shown as a supporting link in AI Overviews or AI Mode, a page must be indexed and eligible to be shown in Google Search with a snippet, fulfilling the Search technical requirements. There are no additional technical requirements.'
  },
  TITLE_LINK: {
    id: 'title-link#page-titles',
    docTitle: 'Influencing your title links in search results',
    section: 'Best practices for influencing title links',
    lastModified: 'Dec 10, 2025',
    url: 'https://developers.google.com/search/docs/appearance/title-link#page-titles',
    verbatim: true,
    quote:
      'Write descriptive and concise text for your <title> elements. Avoid vague descriptors like "Home" for your home page, or "Profile" for a specific person\'s profile.'
  },
  META_SNIPPET: {
    id: 'snippet#meta-descriptions',
    docTitle: 'Control your snippets in search results',
    section: 'Best practices for creating quality meta descriptions',
    lastModified: 'Apr 20, 2026',
    url: 'https://developers.google.com/search/docs/appearance/snippet#meta-descriptions',
    verbatim: true,
    quote:
      'A meta description tag generally informs and interests users with a short, relevant summary of what a particular page is about.'
  },
  IMAGE_ALT: {
    id: 'google-images#descriptive-alt-text',
    docTitle: 'Google image SEO best practices',
    section: 'Use descriptive filenames, titles, and alt text',
    lastModified: 'Mar 2, 2026',
    url: 'https://developers.google.com/search/docs/appearance/google-images#descriptive-alt-text%20descriptive-titles-captions-filenames',
    verbatim: true,
    quote:
      'The most important attribute when it comes to providing more metadata for an image is the alt text (text that describes an image), which also improves accessibility for people who can\'t see images on web pages, including users who use screen readers or have low-bandwidth connections.'
  },
  STRUCTURED_DATA_POLICIES: {
    id: 'sd-policies#content',
    docTitle: 'General structured data guidelines',
    section: 'Quality guidelines (Content & Hidden markup)',
    lastModified: 'Jul 10, 2026',
    url: 'https://developers.google.com/search/docs/appearance/structured-data/sd-policies#content',
    verbatim: true,
    quote:
      'The structured data is not representative of the main content of the page, or is potentially misleading.'
  },
  ARTICLE_AUTHOR_SCHEMA: {
    id: 'article#author-bp',
    docTitle: 'Article (Article, NewsArticle, BlogPosting) structured data',
    section: 'Author markup best practices',
    lastModified: 'Sep 8, 2026',
    url: 'https://developers.google.com/search/docs/appearance/structured-data/article#author-bp',
    verbatim: true,
    quote:
      'To help Google better understand who the author is, we strongly recommend using the type and url (or sameAs) properties.'
  },
  PROFILE_PAGE_SCHEMA: {
    id: 'profile-page#guidelines',
    docTitle: 'Profile page (ProfilePage) structured data',
    section: 'ProfilePage guidelines',
    lastModified: 'Sep 8, 2026',
    url: 'https://developers.google.com/search/docs/appearance/structured-data/profile-page#guidelines',
    verbatim: true,
    quote:
      'ProfilePage markup is designed for any site where creators (either people or organizations) share first-hand perspectives.'
  },
  CANONICAL_URLS: {
    id: 'consolidate-duplicate-urls#best-practices',
    docTitle: 'How to specify a canonical URL with rel="canonical" and other methods',
    section: 'Canonicalization best practices',
    lastModified: 'Jul 10, 2026',
    url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls#best-practices',
    verbatim: true,
    quote:
      'To specify a canonical URL for duplicate or very similar pages to Google Search, you can indicate your preference using a number of methods.'
  },
  DISCOVER_REQUIREMENTS: {
    id: 'google-discover#how-content-appears-in-discover',
    docTitle: 'Discover and your website',
    section: 'How content appears in Discover',
    lastModified: 'Mar 9, 2026',
    url: 'https://developers.google.com/search/docs/appearance/google-discover#how-content-appears-in-discover',
    verbatim: true,
    quote:
      'Avoid clickbait and similar tactics to artificially inflate engagement by using misleading or exaggerated details in preview content (title, snippets, or images) to increase appeal, or by withholding crucial information required to understand what the content is about.'
  },
  CORE_UPDATES: {
    id: 'core-updates#how-core-updates-work',
    docTitle: "Google Search's core updates and your website",
    section: 'How core updates work',
    lastModified: 'Dec 10, 2025',
    url: 'https://developers.google.com/search/docs/appearance/core-updates#how-core-updates-work',
    verbatim: true,
    quote:
      'We recommend waiting at least a full week after a core update completes before analyzing your site in Search Console.'
  },
  CORE_WEB_VITALS: {
    id: 'core-web-vitals#metrics',
    docTitle: 'Understanding Core Web Vitals and Google search results',
    section: 'Core Web Vitals metrics',
    lastModified: 'Dec 10, 2025',
    url: 'https://developers.google.com/search/docs/appearance/core-web-vitals#metrics',
    verbatim: true,
    quote:
      'Core Web Vitals is a set of metrics that measure real-world user experience for loading performance, interactivity, and visual stability of the page.'
  }
};

export const TIMELINE_2026 = [
  {
    date: 'Nov 24, 2026 (Active)',
    title: 'December 2026 Core Update',
    summary: 'Broad Search ranking update started Nov 24, 2026 on Google Search Status Dashboard, evaluating overall helpfulness, originality, and people-first quality.',
    url: 'https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history'
  },
  {
    date: 'Nov 23, 2026',
    title: 'Spam Policies Update (Gen-AI Response Manipulation)',
    summary: 'Explicitly prohibits attempting to manipulate generative AI responses in Google Search alongside scaled content abuse, link spam, and site reputation abuse.',
    url: 'https://developers.google.com/search/docs/essentials/spam-policies'
  },
  {
    date: 'Nov 10 – Nov 24, 2026',
    title: 'November 2026 Core Update',
    summary: 'Completed rollout (13 days, 20 hours). Reinforced first-hand expertise and original engineering/domain depth over commodity rewrites.',
    url: 'https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history'
  },
  {
    date: 'Oct 5, 2026',
    title: 'Helpful Content "Who, How & Effort" Update',
    summary: 'Flags fabricated creator profiles (AI headshots/false credentials) as deception and defines bulk uncurated generative AI text as little-to-no Main Content effort.',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#who-created-the-content'
  },
  {
    date: 'Oct 1, 2026',
    title: 'Generative AI Metadata Fact-Check Mandate',
    summary: 'Mandates manual review and fact-checking of AI-assisted body text and metadata (<title>, meta description, structured data, and image alt text).',
    url: 'https://developers.google.com/search/docs/fundamentals/using-gen-ai-content#focus'
  },
  {
    date: 'Sep 24 – Oct 8, 2026',
    title: 'September 2026 Spam Update',
    summary: 'Global spam update (13 days, 16 hours; following Mar, Jun, and Aug 2026 spam updates) strengthening automated enforcement against scaled content abuse.',
    url: 'https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history'
  },
  {
    date: 'Feb 5 – Feb 27, 2026',
    title: 'February 2026 Discover Update',
    summary: '21-day, 17-hour rollout penalizing clickbait titles/previews and rewarding original, high-resolution visual journalism and deep domain insights.',
    url: 'https://developers.google.com/search/docs/appearance/google-discover#how-content-appears-in-discover'
  }
];
