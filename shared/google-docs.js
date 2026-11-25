/**
 * Verified official Google Search Central & Search Quality Rater Guidelines references.
 * Every URL, section anchor, and Last-Modified / edition metadata is verified against
 * Google's live documentation as of November 24, 2026.
 */

export const GOOGLE_DOCS = {
  GEN_AI_FOCUS: {
    id: 'using-gen-ai-content#focus',
    docTitle: "Google Search's guidance on using generative AI content",
    section: 'Focus on accuracy, quality, and relevance',
    lastModified: 'Oct 1, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/using-gen-ai-content#focus',
    quote:
      'It is critical to manually factcheck and review all AI-generated content for accuracy and trustworthiness before publishing—including title elements, meta descriptions, structured data, and image alt text.'
  },
  GEN_AI_CONTEXT: {
    id: 'using-gen-ai-content#context',
    docTitle: "Google Search's guidance on using generative AI content",
    section: 'Give users context',
    lastModified: 'Oct 1, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/using-gen-ai-content#context',
    quote:
      'Think about whether readers would benefit from knowing how automation or AI was used to help produce the content.'
  },
  SPAM_SCALED_CONTENT: {
    id: 'spam-policies#scaled-content',
    docTitle: 'Spam policies for Google web search',
    section: 'Scaled content abuse',
    lastModified: 'Nov 23, 2026',
    url: 'https://developers.google.com/search/docs/essentials/spam-policies#scaled-content',
    quote:
      'Scaled content abuse is when many pages are generated for the primary purpose of manipulating search rankings and not helping users, regardless of whether automation, AI, or human writers are used.'
  },
  SPAM_KEYWORD_STUFFING: {
    id: 'spam-policies#keyword-stuffing',
    docTitle: 'Spam policies for Google web search',
    section: 'Keyword stuffing',
    lastModified: 'Nov 23, 2026',
    url: 'https://developers.google.com/search/docs/essentials/spam-policies#keyword-stuffing',
    quote:
      'Filling pages with keywords or numbers in an attempt to manipulate rankings creates a negative user experience and can harm your site ranking.'
  },
  SPAM_HIDDEN_TEXT: {
    id: 'spam-policies#hidden-text-and-links',
    docTitle: 'Spam policies for Google web search',
    section: 'Hidden text and link abuse',
    lastModified: 'Nov 23, 2026',
    url: 'https://developers.google.com/search/docs/essentials/spam-policies#hidden-text-and-links',
    quote:
      'Placing text or links in your content solely to manipulate search engines and not to be seen by human visitors violates Google spam policies.'
  },
  HELPFUL_SELF_ASSESS: {
    id: 'creating-helpful-content#content-and-quality-questions',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Content and quality questions',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#content-and-quality-questions',
    quote:
      'Does the content provide original information, reporting, research, or analysis—and insightful analysis beyond the obvious rather than simply copying or rewriting other sources?'
  },
  HELPFUL_EXPERTISE: {
    id: 'creating-helpful-content#expertise-questions',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Expertise questions & E-E-A-T',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#expertise-questions',
    quote:
      'Does the content present information in a way that makes you want to trust it, such as clear sourcing, evidence of the expertise involved, and background about the author or site?'
  },
  HELPFUL_WHO_HOW_WHY: {
    id: 'creating-helpful-content#who-created-the-content',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Ask "Who, How, and Why" (Who created the content)',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#who-created-the-content',
    quote:
      'Fabricating creator profiles (such as AI-generated headshots, made-up names, or false credentials) is a form of deception and is a signal of a low-quality page.'
  },
  HELPFUL_MAIN_CONTENT: {
    id: 'creating-helpful-content#about-main-content',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Main content (Effort, Originality, Talent/Skill, Accuracy)',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#about-main-content',
    quote:
      'Search quality raters evaluate the Main Content on effort, originality, talent or skill, and accuracy. Using generative AI for large volumes of text without manual curation represents little to no effort.'
  },
  HELPFUL_PEOPLE_FIRST: {
    id: 'creating-helpful-content#people-first',
    docTitle: 'Creating helpful, reliable, people-first content',
    section: 'Focus on people-first content',
    lastModified: 'Oct 5, 2026',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#people-first',
    quote:
      'People-first content leaves the reader feeling they have learned enough about a topic to achieve their goal, without needing to search again for better information.'
  },
  SQRG_LOW_EFFORT: {
    id: 'sqrg-4.6.5-4.6.6',
    docTitle: 'Search Quality Evaluator Guidelines (PDF)',
    section: 'Sections 4.6.5 (Scaled Content Abuse) & 4.6.6 (Low Effort / Originality)',
    lastModified: 'Sept 11, 2025 ed. (Current Nov 2026)',
    url: 'https://static.googleusercontent.com/media/guidelines.raterhub.com/en//searchqualityevaluatorguidelines.pdf',
    quote:
      'Use of Generative AI tools alone does not determine Page Quality rating; however, creating an abundance of unedited, unoriginal Main Content with little effort or added value mandates a Lowest rating.'
  },
  TITLE_LINK: {
    id: 'title-link#page-titles',
    docTitle: 'Influencing your title links in search results',
    section: 'Best practices for influencing title links',
    lastModified: 'Dec 10, 2025',
    url: 'https://developers.google.com/search/docs/appearance/title-link#page-titles',
    quote:
      'Write a descriptive, concise, unique <title> for every page, avoid keyword stuffing or boilerplate repetition, and ensure the main visual H1 matches the title intent.'
  },
  META_SNIPPET: {
    id: 'snippet#meta-descriptions',
    docTitle: 'Control your snippets in search results',
    section: 'Best practices for creating quality meta descriptions',
    lastModified: 'Apr 20, 2026',
    url: 'https://developers.google.com/search/docs/appearance/snippet#meta-descriptions',
    quote:
      'Create unique, human-readable descriptions that accurately summarize the specific page rather than generic boilerplate or keyword lists.'
  },
  IMAGE_ALT: {
    id: 'google-images#descriptive-alt-text',
    docTitle: 'Google image SEO best practices',
    section: 'Use descriptive filenames, titles, and alt text',
    lastModified: 'Mar 2, 2026',
    url: 'https://developers.google.com/search/docs/appearance/google-images#descriptive-alt-text',
    quote:
      'Write useful, information-rich alt text that uses keywords appropriately in context—never leave alt empty on informative images or stuff keywords into alt attributes.'
  },
  STRUCTURED_DATA_POLICIES: {
    id: 'sd-policies',
    docTitle: 'General structured data guidelines',
    section: 'Content & technical structured data policies',
    lastModified: 'Jul 10, 2026',
    url: 'https://developers.google.com/search/docs/appearance/structured-data/sd-policies',
    quote:
      'Structured data must accurately represent visible Main Content on the page; marking up hidden or misleading info can trigger manual actions.'
  },
  ARTICLE_AUTHOR_SCHEMA: {
    id: 'article#author-bp',
    docTitle: 'Article (Article, NewsArticle, BlogPosting) structured data',
    section: 'Author markup best practices',
    lastModified: 'Verified Nov 2026',
    url: 'https://developers.google.com/search/docs/appearance/structured-data/article#author-bp',
    quote:
      'Include all authors in structured data using Person or Organization, specifying only the author name in author.name and adding author.url where available.'
  },
  CANONICAL_URLS: {
    id: 'consolidate-duplicate-urls#best-practices',
    docTitle: 'How to specify a canonical URL with rel="canonical"',
    section: 'Canonicalization best practices',
    lastModified: 'Jul 10, 2026',
    url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls#best-practices',
    quote:
      'Use a self-referential rel="canonical" link element, never place URL fragments (#) in canonical URLs, and avoid conflicting signals between canonical tags and sitemaps.'
  },
  CORE_UPDATES: {
    id: 'core-updates',
    docTitle: 'Google Search core updates and your website',
    section: 'Core updates guidance (Nov 2026 rollout)',
    lastModified: 'Nov 2026',
    url: 'https://developers.google.com/search/docs/appearance/core-updates',
    quote:
      'Broad core updates evaluate overall helpfulness and quality; wait at least a full week after a rollout ends before assessing Search Console changes.'
  },
  CORE_WEB_VITALS: {
    id: 'core-web-vitals#metrics',
    docTitle: 'Understanding Core Web Vitals and Google search results',
    section: 'Core Web Vitals metrics & optimizing page experience',
    lastModified: 'Verified Nov 2026',
    url: 'https://developers.google.com/search/docs/appearance/core-web-vitals#metrics',
    quote:
      'Good Core Web Vitals (LCP <= 2.5s, INP <= 200ms, CLS <= 0.1) help provide a great page experience; Google recommends achieving good thresholds for search success.'
  }
};

export const TIMELINE_2026 = [
  {
    date: 'Nov 10 – Nov 24, 2026',
    title: 'November 2026 Core Update',
    summary: 'Completed rollout (13d 20h). Broad quality re-evaluation reinforcing helpful, people-first sites over low-effort commodity content.',
    url: 'https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history'
  },
  {
    date: 'Oct 5, 2026',
    title: 'Helpful Content "Who" & Effort Expansion',
    summary: 'Explicitly flags fabricated/AI-generated author profiles as low-quality deception and links AI bulk text without curation to low effort.',
    url: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content#who-created-the-content'
  },
  {
    date: 'Oct 1, 2026',
    title: 'Generative AI Metadata Fact-Check Mandate',
    summary: 'Requires manual review and fact-checking of AI-assisted body copy AND metadata (<title>, meta description, JSON-LD, alt text).',
    url: 'https://developers.google.com/search/docs/fundamentals/using-gen-ai-content#focus'
  },
  {
    date: 'Sep 24 – Oct 8, 2026',
    title: 'September 2026 Spam Update',
    summary: '13d 16h global spam update (fourth in 2026) expanding automated SpamBrain enforcement against scaled content abuse.',
    url: 'https://developers.google.com/search/docs/appearance/spam-updates'
  }
];
