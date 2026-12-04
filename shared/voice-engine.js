/**
 * Human Voice, Anti-Slop Craft & Reader-Resonance Engine.
 *
 * Evaluates whether prose reads like a real builder reflecting on lived work
 * (short punchy claims, concrete friction, direct reader connection, specific facts)
 * vs. unedited LLM slop / corporate brochure / textbook outline scaffolding.
 *
 * Pure & deterministic. Runs identically in Chrome Side Panel and Node.js evals.
 */

import { GOOGLE_DOCS } from './google-docs.js';
import { buildSafeCodeFence } from './url-safety.js';

const HARD_CLICHE_PATTERNS = [
  { label: "In today's fast-paced / digital world", regex: /\bin today['’]s (?:fast[- ]paced|ever[- ]changing|digital|modern|hyper[- ]connected) (?:world|landscape|era|age)\b/i },
  { label: 'Ever-evolving landscape', regex: /\bever[- ]evolving (?:landscape|world|ecosystem|field|realm)\b/i },
  { label: 'Delve into', regex: /\bdelv(?:e|ing|ed) (?:deep(?:er)? )?into\b/i },
  { label: 'Tapestry / rich tapestry', regex: /\b(?:rich |intricate )?tapestry of\b/i },
  { label: 'Game-changer / revolutionize the way', regex: /\b(?:a true |ultimate |total )?game[- ]changer\b|\brevolutioniz(?:e|es|ing) the way\b/i },
  { label: 'Unlock the power / full potential', regex: /\bunlock(?:ing)? the (?:power|full potential|secrets|true potential) of\b/i },
  { label: 'Without further ado / buckle up', regex: /\bwithout further ado\b|\bbuckle up\b/i },
  { label: "Let's dive right in", regex: /\blet['’]s dive (?:right |straight )?in\b/i },
  { label: 'It is important / crucial to note', regex: /\bit is (?:important|crucial|essential|worth) (?:to )?not(?:e|ing) that\b/i },
  { label: 'In conclusion, navigating/embracing', regex: /\b(?:in conclusion|to sum up|all in all),?\s+(?:navigating|embracing|understanding|leveraging|mastering)\b/i },
  { label: 'Navigating the complexities', regex: /\bnavigating the complexities of\b/i },
  { label: 'Testament to / beacon of / treasure trove', regex: /\b(?:a (?:true )?testament to|beacon of|treasure trove of)\b/i },
  { label: 'Whether beginner or seasoned expert', regex: /\bwhether you['’]?re a (?:beginner|novice|newcomer) or (?:a )?(?:seasoned|experienced) (?:pro|expert|developer|veteran)\b/i }
];

const ANTITHESIS_SLOP_PATTERNS = [
  { label: "Not just X, it's Y antithesis", regex: /\b(?:it['’]s|is|are|isn['’]t|aren['’]t) not (?:just|merely|simply|only) (?:about )?[^.!?;]{3,55}?(?:\u2014|--|;|,\s*it['’]s|\s+it['’]s|\s+but rather)\b/i },
  { label: "More than just X, it's Y", regex: /\bmore than (?:just|merely) [^.!?;]{3,45}?[,\u2014-]\s*it['’]s\b/i }
];

const SOFT_BUZZWORD_REGEX = /\b(?:seamlessly|leverage|leveraging|harness(?:ing)? the power|cutting[- ]edge|robust solution|synergy|holistic|streamline)\b/gi;

const OUTLINE_HEADING_PATTERNS = [
  { label: 'Roman-numeral textbook outline', regex: /^(?:[IVX]{1,4})\.\s+\S+/ },
  { label: 'Textbook "Introduction / New Dawn" heading', regex: /^introduction\b|:\s*a new (?:dawn|era)\b/i },
  { label: 'Encyclopedic "Brief History / Background" heading', regex: /^(?:a )?brief history of\b|^background and overview$/i },
  { label: 'AI template report heading', regex: /^(?:executive summary|at[- ]a[- ]glance(?: comparison)?|core identity|signature features|key differentiators)\b/i },
  { label: 'Boilerplate recap heading', regex: /^(?:in conclusion|conclusion:\s*(?:the future|embracing|unlocking)|final thoughts and conclusion|wrapping it all up)\b/i },
  { label: 'Hype subtitle heading', regex: /:\s*(?:reactive superpowers|unleashing .*|revolutionizing .*)$/i }
];

const THROAT_CLEARING_INTRO_REGEX = /\b(?:the aim (?:of this (?:article|post|guide) )?is to provide a comprehensive understanding|in this comprehensive (?:guide|article),?\s+we will explore|this (?:article|post|guide) explores the evolution of)\b/i;

const BROCHURE_HYPE_PATTERNS = [
  { label: 'paradigm shift', regex: /\bparadigm shift\b/i },
  { label: 'comprehensive understanding', regex: /\bcomprehensive understanding\b/i },
  { label: 'revolutionize / transformative', regex: /\brevolutioniz(?:e|es|ing)\b|\btransformative (?:impact|power|shift)\b/i },
  { label: 'dominate / area of excellence', regex: /\bdominat(?:e|es|ing) (?:different segments|the (?:market|landscape|industry))\b|\bdistinct area of excellence\b/i },
  { label: 'unmatched / purpose-built / go-to brochure', regex: /\b(?:is|are) unmatched for\b|\bpurpose[- ]built for\b|\bthe go[- ]to [a-z-]+ model for\b/i },
  { label: 'superpowers / empowers developers', regex: /\b(?:reactive |coding |developer )?superpowers\b|\bempowers? (?:developers|teams|organizations) to\b/i },
  { label: 'next-generation / industry-leading', regex: /\bnext[- ]generation (?:solution|platform|architecture)\b|\bindustry[- ]leading\b/i }
];

const BUILDER_FRICTION_PATTERNS = [
  /\b(?:i|we) (?:tested|checked|built|ran|hit|tried|measured|debugged|wrote|fixed|found|switched|verified|deployed|noticed|migrated|shipped|broke)\b/i,
  /\bin (?:my|our) (?:experience|testing|benchmarks?|production|setup|project|app|repo|blog)\b/i,
  /\b(?:fails?|failed|failure|broke|broken|lies?|lied|trap|traps|gotcha|caveat|trade-?offs?|pitfall|workaround|surprised|annoying|subtle bug)\b/i,
  /\b(?:don['’]t|do not|never|avoid) (?:print|use|call|pass|rely on|trust|put|set|ship|write)\b/i,
  /\b(?:why it says that|here['’]s what happened|under the hood|in practice|only i |my [a-z]+ api)\b/i
];

const WEASEL_CLAIM_REGEX = /\b(?:studies show|research (?:shows|indicates|suggests)|experts (?:agree|say|recommend)|it is widely (?:known|accepted|considered|believed)|many (?:developers|engineers|experts) (?:believe|argue|say))\b/i;

const SYMMETRIC_COMPARISON_STARTER = /^[A-Z][A-Za-z0-9 .+-]{1,28}\s+(?:leads in|excels in|is the most|is unmatched for|is purpose-built for|is the go-to|is Anthropic['’]s|is OpenAI['’]s|is Google['’]s)\b/;

function clamp(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function splitVoiceSentences(text) {
  return (text || '')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'“(])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 8);
}

export function cleanWordTokens(text) {
  return (text || '')
    .toLowerCase()
    .replace(/['’](?=[a-z])/g, '') // keep contractions together: let's -> lets, don't -> dont
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function stdDev(values) {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Returns true when `<html lang>` explicitly declares a non-English language.
 */
export function isNonEnglishLang(lang) {
  const clean = String(lang || '').trim().toLowerCase();
  return Boolean(clean && !/^en(?:[-_]|$)/.test(clean));
}

/**
 * Determines which voice calibration applies to this page:
 * - 'index'            : Homepage / blog listing
 * - 'profile'          : Developer portfolio / ProfilePage
 * - 'non-english'      : Non-English page where English prose regexes are paused
 * - 'editorial-neutral': Product docs, journalism, or SaaS editorial (neutral 3rd-person)
 * - 'reference-guide'  : Code-dense command/API cheat-sheet
 * - 'builder-narrative': Technical blog post / essay / comparison where human voice & reflection matter
 */
export function inferVoiceMode(snapshot, pageType = 'article', voiceProfile = 'auto') {
  if (pageType === 'index') return 'index';
  if (pageType === 'profile') return 'profile';
  if (isNonEnglishLang(snapshot?.lang)) return 'non-english';
  if (voiceProfile === 'editorial') return 'editorial-neutral';
  if (voiceProfile === 'reference') return 'reference-guide';
  if (voiceProfile === 'builder') return 'builder-narrative';

  const prose = snapshot?.mainProseWords || 0;
  const codeBlocks = snapshot?.codeBlockCount || 0;
  const codeWords = snapshot?.mainCodeWords || 0;

  if (codeBlocks >= 6 && prose <= 460 && codeWords >= prose * 0.65) {
    return 'reference-guide';
  }
  return 'builder-narrative';
}

function checkClichesAndAntithesis(snapshot, voiceMode = 'builder-narrative') {
  if (voiceMode === 'non-english') {
    return {
      id: 'voice-cliche-antithesis',
      dimension: 'Human Voice & Anti-Slop',
      title: 'LLM Clichés & Rhetorical Antithesis',
      confidence: 'heuristic',
      status: 'info',
      score: 90,
      weight: 20,
      summary: `English-only cliché heuristics paused for lang="${snapshot?.lang || 'non-en'}".`,
      evidence: [`Detected non-English document language ("${snapshot?.lang || 'unknown'}"). No English cliché penalty applied.`],
      findings: [],
      highlightIds: [],
      fluffCuts: [],
      socraticPrompts: [],
      whyItMatters: 'Deterministic cliché patterns target English prose; non-English pages are never penalized by English regexes.',
      howToHumanize: 'Optional: use AI Review (Chrome Built-in AI or a multilingual LLM) for native-language voice review.',
      docRef: GOOGLE_DOCS.SQRG_LOW_EFFORT
    };
  }
  const hardHits = [];
  const antithesisHits = [];
  let softCount = 0;
  const softExamples = [];
  const highlightIds = new Set();

  for (const p of snapshot.paragraphs || []) {
    const sentences = splitVoiceSentences(p.text);
    const units = sentences.length > 0 ? sentences : [p.text];

    for (const s of units) {
      for (const pat of HARD_CLICHE_PATTERNS) {
        if (pat.regex.test(s)) {
          highlightIds.add(p.auditId);
          hardHits.push({
            auditId: p.auditId,
            label: pat.label,
            snippet: s.slice(0, 170)
          });
        }
      }
      for (const anti of ANTITHESIS_SLOP_PATTERNS) {
        if (anti.regex.test(s)) {
          highlightIds.add(p.auditId);
          antithesisHits.push({
            auditId: p.auditId,
            label: anti.label,
            snippet: s.slice(0, 170)
          });
        }
      }
      const softMatches = s.match(SOFT_BUZZWORD_REGEX);
      if (softMatches) {
        softCount += softMatches.length;
        if (softExamples.length < 3) {
          softExamples.push({ auditId: p.auditId, word: softMatches[0], snippet: s.slice(0, 140) });
        }
      }
    }
  }

  const prose = Math.max(120, snapshot.mainProseWords || 120);
  const softPer1k = (softCount / prose) * 1000;
  const softClustered = softCount >= 3 && softPer1k >= 2.8;
  if (softClustered) {
    softExamples.forEach((e) => highlightIds.add(e.auditId));
  }

  let score = 98;
  score -= hardHits.length * 18;
  if (antithesisHits.length >= 2) score -= antithesisHits.length * 12;
  else if (antithesisHits.length === 1) score -= 5;
  if (softClustered) score -= Math.min(20, softCount * 5);

  score = clamp(score);
  let status = 'pass';
  if (hardHits.length >= 3 || score < 58) status = 'fail';
  else if (hardHits.length >= 1 || antithesisHits.length >= 2 || softClustered) status = 'warn';

  const findings = [
    ...hardHits.slice(0, 4).map((h) => ({
      auditId: h.auditId,
      measured: h.label,
      expected: 'Direct plain-English phrasing',
      snippet: h.snippet,
      fix: 'Delete the throat-clearing cliché and start directly with the subject + concrete verb.'
    })),
    ...antithesisHits.slice(0, 3).map((a) => ({
      auditId: a.auditId,
      measured: a.label,
      expected: '<= 1 rhetorical antithesis per post',
      snippet: a.snippet,
      fix: 'State what the thing actually does in one direct clause instead of "It\'s not just X, it\'s Y".'
    }))
  ];

  if (softClustered) {
    findings.push({
      auditId: softExamples[0]?.auditId || null,
      measured: `${softCount} corporate buzzwords (${softPer1k.toFixed(1)}/1k words)`,
      expected: '< 3 clustered buzzwords',
      snippet: softExamples.map((e) => `"${e.word}"`).join(', '),
      fix: 'Swap "leverage / seamlessly / robust" for plain verbs ("use", "call", "handles 404s").'
    });
  }

  const totalFlagged = hardHits.length + (antithesisHits.length >= 2 ? antithesisHits.length : 0) + (softClustered ? 1 : 0);

  return {
    id: 'voice-cliche-antithesis',
    dimension: 'Human Voice & Anti-Slop',
    title: 'LLM Clichés & Rhetorical Antithesis',
    confidence: 'heuristic',
    status,
    score,
    weight: 20,
    summary:
      totalFlagged === 0
        ? 'Zero unedited LLM filler clichés or "not just X, it\'s Y" rhetorical loops.'
        : `Flagged ${hardHits.length} hard LLM cliché(s)${antithesisHits.length ? `, ${antithesisHits.length} antithesis formula(s)` : ''}${softClustered ? `, and ${softCount} buzzwords` : ''}.`,
    evidence:
      findings.length > 0
        ? findings.map((f) => `[${f.measured}] "${f.snippet}"`)
        : [`Clean prose (${softCount} isolated soft buzzword${softCount === 1 ? '' : 's'} ignored, no false penalty).`],
    findings,
    highlightIds: Array.from(highlightIds),
    fluffCuts: hardHits.slice(0, 3).map((h) => `Cut "${h.label}" from: "${h.snippet}"`),
    socraticPrompts:
      status === 'pass'
        ? []
        : ['What single concrete fact was that sentence trying to say if you strip every adjective?'],
    whyItMatters:
      'Unedited LLM transitions ("delve into", "in today\'s fast-paced world", repeated "not just X, it\'s Y") tell readers and quality raters no human editor trimmed the draft.',
    howToHumanize:
      status === 'pass'
        ? 'Keep using plain verbs ("use", "breaks", "waits") over synthetic transitions.'
        : 'Delete flagged opener clauses outright; start the sentence with the concrete API, file, or bug.',
    docRef: GOOGLE_DOCS.SQRG_LOW_EFFORT
  };
}

function checkOutlineScaffolding(snapshot, voiceMode) {
  if (voiceMode === 'index' || voiceMode === 'profile') {
    return {
      id: 'voice-outline-scaffolding',
      dimension: 'Human Voice & Anti-Slop',
      title: 'Heading Authenticity vs. AI Outline Scaffolding',
      confidence: 'deterministic',
      status: 'pass',
      score: 96,
      weight: 14,
      summary: `${voiceMode === 'profile' ? 'Profile' : 'Index'} section headings look clean and non-templated.`,
      evidence: [`Page mode: ${voiceMode}`],
      findings: [],
      highlightIds: [],
      fluffCuts: [],
      socraticPrompts: [],
      whyItMatters: 'Authentic headings orient readers immediately without textbook filler.',
      howToHumanize: 'Headings match page purpose cleanly.',
      docRef: GOOGLE_DOCS.HELPFUL_MAIN_CONTENT
    };
  }

  const h1Text = (snapshot.allH1s?.[0]?.text || '').trim().toLowerCase();
  const headings = (snapshot.headings || []).filter((h) => h.tag === 'h2' || h.tag === 'h3' || h.tag === 'h4');
  const findings = [];
  const highlightIds = new Set();
  const fluffCuts = [];

  for (const h of headings) {
    const clean = h.text.trim();
    if (h.tag === 'h2' && h1Text && clean.toLowerCase() === h1Text) {
      highlightIds.add(h.auditId);
      findings.push({
        auditId: h.auditId,
        measured: `<h2> duplicates <h1> verbatim`,
        expected: 'Distinct section H2',
        snippet: clean,
        fix: 'Delete the duplicate <h2> right under <h1>.'
      });
      fluffCuts.push(`Delete duplicate <h2> "${clean}" (already in <h1>).`);
      continue;
    }

    if (voiceMode === 'non-english') continue;

    for (const pat of OUTLINE_HEADING_PATTERNS) {
      if (pat.regex.test(clean)) {
        highlightIds.add(h.auditId);
        findings.push({
          auditId: h.auditId,
          measured: pat.label,
          expected: 'Problem- or action-specific heading',
          snippet: `<${h.tag}> ${clean}`,
          fix: 'Rename heading to state the concrete case, failure mode, or rule (e.g. "Why upstream 404s get masked").'
        });
        fluffCuts.push(`Replace textbook heading "${clean}" with a concrete claim or step.`);
        break;
      }
    }
  }

  const openingParas = voiceMode === 'non-english' ? [] : (snapshot.paragraphs || []).slice(0, 3);
  for (const p of openingParas) {
    if (THROAT_CLEARING_INTRO_REGEX.test(p.text)) {
      highlightIds.add(p.auditId);
      findings.push({
        auditId: p.auditId,
        measured: 'Meta "aim of this article" throat-clearing intro',
        expected: 'Immediate hook or TL;DR outcome',
        snippet: p.text.slice(0, 160),
        fix: 'Cut "The aim is to provide..." and open with the exact problem or outcome.'
      });
      fluffCuts.push(`Cut throat-clearing intro: "${p.text.slice(0, 120)}..."`);
    }
  }

  let score = clamp(98 - findings.length * 16);
  let status = 'pass';
  if (findings.length >= 3) status = 'fail';
  else if (findings.length >= 1) status = 'warn';

  return {
    id: 'voice-outline-scaffolding',
    dimension: 'Human Voice & Anti-Slop',
    title: 'Heading Authenticity vs. AI Outline Scaffolding',
    confidence: 'deterministic',
    status,
    score,
    weight: 18,
    summary:
      findings.length === 0
        ? `All ${headings.length} subheading(s) read like human-written claims or steps with no textbook scaffolding.`
        : `Found ${findings.length} textbook/AI outline marker(s) in headings or intro.`,
    evidence:
      findings.length > 0
        ? findings.slice(0, 5).map((f) => `[${f.measured}] ${f.snippet}`)
        : [`Checked ${headings.length} subheadings for Roman numerals, "Executive Summary", H1==H2 duplicates, and meta intros.`],
    findings,
    highlightIds: Array.from(highlightIds),
    fluffCuts,
    socraticPrompts:
      findings.length > 0
        ? ['If a senior engineer skims only your H2s in 5 seconds, what concrete surprise or decision should each H2 reveal?']
        : [],
    whyItMatters:
      'Headings like "I. Introduction: A New Dawn", "Executive Summary", or "Core Identity" scream raw LLM outline generation before the reader even reaches paragraph two.',
    howToHumanize:
      findings.length === 0
        ? 'Your headings read like specific, human-written claims and steps. Keep that standard.'
        : 'Rewrite abstract outline labels into short, concrete statements ("What breaks first", "Verify signatures on raw bytes").',
    docRef: GOOGLE_DOCS.HELPFUL_MAIN_CONTENT
  };
}

function checkBrochureVsFriction(snapshot, voiceMode) {
  if (voiceMode === 'non-english') {
    return {
      id: 'voice-brochure-vs-friction',
      dimension: 'Human Voice & Anti-Slop',
      title: 'Brochure Hype vs. Lived Builder Friction',
      confidence: 'heuristic',
      status: 'info',
      score: 90,
      weight: 16,
      summary: `English-only brochure & friction heuristics paused for lang="${snapshot?.lang || 'non-en'}".`,
      evidence: [`Mode: non-english (${snapshot?.lang || 'unknown'})`],
      findings: [],
      highlightIds: [],
      fluffCuts: [],
      socraticPrompts: [],
      whyItMatters: 'English hype and first-hand phrasing markers are paused on non-English documents.',
      howToHumanize: 'Optional: run AI Review for native-language editorial feedback.',
      docRef: GOOGLE_DOCS.HELPFUL_PEOPLE_FIRST
    };
  }

  if (voiceMode === 'index' || voiceMode === 'profile') {
    return {
      id: 'voice-brochure-vs-friction',
      dimension: 'Human Voice & Anti-Slop',
      title: 'Brochure Hype vs. Lived Builder Friction',
      confidence: 'heuristic',
      status: 'pass',
      score: 94,
      weight: 16,
      summary: `Skipped narrative friction requirement on ${voiceMode} page.`,
      evidence: [`Mode: ${voiceMode}`],
      findings: [],
      highlightIds: [],
      fluffCuts: [],
      socraticPrompts: [],
      whyItMatters: 'Narrative friction checks target full articles rather than index/profile pages.',
      howToHumanize: 'No changes needed for index/profile layout.',
      docRef: GOOGLE_DOCS.HELPFUL_PEOPLE_FIRST
    };
  }

  const brochureHits = [];
  const frictionMatches = [];
  const highlightIds = new Set();

  for (const p of snapshot.paragraphs || []) {
    for (const pat of BROCHURE_HYPE_PATTERNS) {
      if (pat.regex.test(p.text)) {
        highlightIds.add(p.auditId);
        brochureHits.push({
          auditId: p.auditId,
          label: pat.label,
          snippet: p.text.slice(0, 165)
        });
      }
    }
    for (const fPat of BUILDER_FRICTION_PATTERNS) {
      const m = p.text.match(fPat);
      if (m && frictionMatches.length < 8) {
        frictionMatches.push(m[0]);
      }
    }
  }

  // Also check headings for lived friction cues (e.g. "the message lies", "Traps in params")
  for (const h of snapshot.headings || []) {
    for (const fPat of BUILDER_FRICTION_PATTERNS) {
      const m = h.text.match(fPat);
      if (m && frictionMatches.length < 8) {
        frictionMatches.push(m[0]);
      }
    }
  }

  const uniqueFriction = Array.from(new Set(frictionMatches.map((x) => x.toLowerCase())));
  const prose = snapshot.mainProseWords || 0;

  let score = 88;
  score -= brochureHits.length * 14;

  if (voiceMode === 'builder-narrative' && prose >= 250) {
    if (uniqueFriction.length >= 3) score += 10;
    else if (uniqueFriction.length >= 1) score += 4;
    else score -= 24; // Zero lived friction or opinion in a full article!
  } else if (voiceMode === 'reference-guide' || voiceMode === 'editorial-neutral') {
    if (uniqueFriction.length >= 1) score += 6;
  }

  score = clamp(score);
  let status = 'pass';
  if (score < 58 || (brochureHits.length >= 3 && uniqueFriction.length === 0)) status = 'fail';
  else if (score < 82 || brochureHits.length >= 1 || (voiceMode === 'builder-narrative' && prose >= 300 && uniqueFriction.length === 0)) {
    status = 'warn';
  }

  const findings = brochureHits.slice(0, 4).map((b) => ({
    auditId: b.auditId,
    measured: `Brochure hype ("${b.label}")`,
    expected: 'Concrete trade-off, measurement, or plain behaviour',
    snippet: b.snippet,
    fix: `Replace "${b.label}" with the exact behaviour, constraint, or failure case you observed.`
  }));

  if (voiceMode === 'builder-narrative' && prose >= 250 && uniqueFriction.length === 0) {
    findings.push({
      auditId: snapshot.paragraphs?.[0]?.auditId || null,
      measured: '0 lived friction / testing / caution markers',
      expected: '>= 2 real-world friction, version, or trade-off cues',
      snippet: (snapshot.paragraphs?.[0]?.text || '').slice(0, 150),
      fix: 'Add [YOUR_TAKE]: what broke first, which version you tested, or when NOT to use this.'
    });
  }

  const socraticPrompts = [];
  if (status !== 'pass') {
    socraticPrompts.push(
      'What broke, lied, or surprised you the first time you ran or compared this in a real project?',
      'What is one situation where you would tell a teammate "Do NOT use this", and why?'
    );
  }

  return {
    id: 'voice-brochure-vs-friction',
    dimension: 'Human Voice & Anti-Slop',
    title: 'Brochure Hype vs. Lived Builder Friction',
    confidence: 'heuristic',
    status,
    score,
    weight: 22,
    summary:
      status === 'pass'
        ? `Strong builder voice (${uniqueFriction.length} lived friction/testing cue(s), ${brochureHits.length} brochure hype phrases).`
        : `${brochureHits.length} press-release hype phrase(s) and ${uniqueFriction.length} lived friction cue(s). Reads too much like vendor/AI copy.`,
    evidence: [
      `Builder friction & caution cues: ${uniqueFriction.length ? uniqueFriction.slice(0, 5).join(', ') : 'None detected'}`,
      ...(brochureHits.length
        ? brochureHits.slice(0, 4).map((b) => `[Brochure: "${b.label}"] "${b.snippet}"`)
        : ['0 marketing/press-release hype phrases detected.'])
    ],
    findings,
    highlightIds: Array.from(highlightIds),
    fluffCuts: brochureHits.slice(0, 3).map((b) => `Strip brochure claim "${b.label}" in: "${b.snippet}"`),
    socraticPrompts,
    whyItMatters:
      'AI models never get paged at 2 AM or fight misleading stack traces, so they default to sunny press-release praise ("paradigm shift", "distinct area of excellence"). Real human builders talk about friction, traps, and trade-offs.',
    howToHumanize:
      status === 'pass'
        ? 'Your post grounds claims in real engineering friction and clear "don\'t do X" boundaries.'
        : 'Cut vendor-style praise and answer the Socratic [YOUR_TAKE] prompts with 2–3 short sentences on what actually happened when you used it.',
    docRef: GOOGLE_DOCS.HELPFUL_PEOPLE_FIRST
  };
}

function checkRhythmHooksAndSymmetry(snapshot, voiceMode) {
  const sentences = [];
  const longWallIds = [];
  const symmetricIds = [];
  let symmetricCount = 0;

  for (const p of snapshot.paragraphs || []) {
    if (p.tag === 'p' && p.wordCount > 115) {
      longWallIds.push(p.auditId);
    }
    if (voiceMode === 'non-english') continue;
    const pSentences = splitVoiceSentences(p.text);
    for (const s of pSentences) {
      const wc = cleanWordTokens(s).length;
      if (wc >= 3) sentences.push(wc);
      if (SYMMETRIC_COMPARISON_STARTER.test(s)) {
        symmetricCount += 1;
        symmetricIds.push(p.auditId);
      }
    }
  }

  const punchyCount = sentences.filter((len) => len >= 4 && len <= 10).length;
  const variation = stdDev(sentences);
  const avgLen = sentences.length ? sentences.reduce((a, b) => a + b, 0) / sentences.length : 0;

  let score = 95;
  const findings = [];
  const highlightIds = new Set([...longWallIds]);

  if (voiceMode === 'builder-narrative' && sentences.length >= 10) {
    if (punchyCount === 0) {
      score -= 16;
      findings.push({
        auditId: snapshot.paragraphs?.[0]?.auditId || null,
        measured: '0 short punchy sentences (4–10 words)',
        expected: '>= 2 crisp anchor sentences',
        snippet: (snapshot.paragraphs?.[0]?.text || '').slice(0, 140),
        fix: 'Drop a crisp 5–9 word thesis line after long explanations (e.g. "The worker drafts the post. A human publishes it.").'
      });
    }
    if (variation < 3.6) {
      score -= 18;
      findings.push({
        auditId: null,
        measured: `Flat sentence variation (σ = ${variation.toFixed(1)} words)`,
        expected: 'σ >= 3.6 words',
        snippet: `Average sentence length: ${avgLen.toFixed(1)} words across ${sentences.length} sentences`,
        fix: 'Mix 6-word takeaways between 22-word technical explanations to break robotic cadence.'
      });
    }
  }

  if (symmetricCount >= 3) {
    score -= 16;
    symmetricIds.forEach((id) => highlightIds.add(id));
    findings.push({
      auditId: symmetricIds[0] || null,
      measured: `${symmetricCount} symmetric "[Model/Tool] leads/excels in..." templates`,
      expected: '< 3 parallel catalog blurbs',
      snippet: 'Repeated "[X] leads in..., [Y] excels in..., [Z] is unmatched for..." catalog pattern',
      fix: 'Replace symmetric catalog blurbs with a compact <table> plus your honest opinion on which 1–2 you actually use.'
    });
  }

  if (longWallIds.length > 0) {
    score -= Math.min(24, longWallIds.length * 10);
    findings.push({
      auditId: longWallIds[0],
      measured: `${longWallIds.length} paragraph(s) > 115 words`,
      expected: '2–4 line scannable paragraphs (<= 115 words)',
      snippet: `Dense paragraph block (${longWallIds.length} detected)`,
      fix: 'Split wall-of-text paragraphs at the point where the topic shifts from setup to fix.'
    });
  }

  score = clamp(score);
  const status = score >= 82 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  return {
    id: 'voice-rhythm-hooks',
    dimension: 'Human Voice & Anti-Slop',
    title: 'Sentence Rhythm, Punchy Hooks & Anti-Symmetry',
    confidence: 'heuristic',
    status,
    score,
    weight: 16,
    summary:
      findings.length === 0
        ? voiceMode === 'non-english'
          ? `English sentence-rhythm heuristics paused for lang="${snapshot?.lang || 'non-en'}" (0 long paragraph walls).`
          : `Natural human rhythm (${punchyCount} punchy <=10w anchor(s), σ=${variation.toFixed(1)}, avg ${avgLen.toFixed(1)}w).`
        : findings.map((f) => f.measured).join('; '),
    evidence: [
      `Sentences: ${sentences.length} · Short punchy (4–10w): ${punchyCount} · Variation σ=${variation.toFixed(1)} · Avg=${avgLen.toFixed(1)}w`,
      ...(symmetricCount >= 3 ? [`Symmetric catalog blurbs detected: ${symmetricCount}`] : []),
      ...(longWallIds.length ? [`Walls of text (>115w): ${longWallIds.length}`] : [])
    ],
    findings,
    highlightIds: Array.from(highlightIds),
    fluffCuts:
      symmetricCount >= 3
        ? ['Convert symmetric "X leads in / Y excels in" prose list into a 4-column Markdown table + 1 opinion paragraph.']
        : [],
    socraticPrompts:
      punchyCount === 0 && voiceMode === 'builder-narrative' && sentences.length >= 10
        ? ['What is the one 7-word sentence you want the reader to remember tomorrow? Put it on its own line.']
        : [],
    whyItMatters:
      'LLMs generate medium-length 20-word sentences in parallel slots ("X excels at A, Y leads in B"). Human writers vary rhythm sharply, using 6-word punches to land insights.',
    howToHumanize:
      findings.length === 0
        ? 'Great cadence. Short thesis sentences and varied paragraph lengths keep the reader hooked.'
        : 'Break up uniform paragraphs, convert catalog blurbs into a table, and land key points in crisp <=10-word sentences.',
    docRef: GOOGLE_DOCS.HELPFUL_PEOPLE_FIRST
  };
}

function checkReaderReflection(snapshot, voiceMode) {
  if (voiceMode === 'non-english') {
    return {
      id: 'voice-reader-reflection',
      dimension: 'Human Voice & Anti-Slop',
      title: 'Reader Connection, Opinion & Closing Reflection',
      confidence: 'heuristic',
      status: 'info',
      score: 90,
      weight: 14,
      summary: `English pronoun & closing-recap heuristics paused for lang="${snapshot?.lang || 'non-en'}".`,
      evidence: [`Mode: non-english (${snapshot?.lang || 'unknown'})`],
      findings: [],
      highlightIds: [],
      fluffCuts: [],
      socraticPrompts: [],
      whyItMatters: 'Pronoun and closing-phrase detectors are English-specific and paused on non-English pages.',
      howToHumanize: 'No action needed for non-English language mode.',
      docRef: GOOGLE_DOCS.HELPFUL_SELF_ASSESS
    };
  }

  if (voiceMode !== 'builder-narrative' || (snapshot.mainProseWords || 0) < 260) {
    return {
      id: 'voice-reader-reflection',
      dimension: 'Human Voice & Anti-Slop',
      title: 'Reader Connection, Opinion & Closing Reflection',
      confidence: 'heuristic',
      status: 'pass',
      score: 92,
      weight: 14,
      summary: `Reader-reflection check adapted for ${voiceMode} (${snapshot.mainProseWords || 0} prose words).`,
      evidence: [`Mode: ${voiceMode}`],
      findings: [],
      highlightIds: [],
      fluffCuts: [],
      socraticPrompts: [],
      whyItMatters: 'Narrative articles resonate when they speak directly to a reader\'s decisions and end with an honest takeaway.',
      howToHumanize: 'Appropriate tone for this page type.',
      docRef: GOOGLE_DOCS.HELPFUL_SELF_ASSESS
    };
  }

  const paras = snapshot.paragraphs || [];
  const fullText = paras.map((p) => p.text).join(' ');
  const readerYouCount = (fullText.match(/\b(?:you|your|you['’]ll|you['’]re)\b/gi) || []).length;
  const firstPersonCount = (fullText.match(/\b(?:i|my|we|our|i['’]ve|we['’]ve)\b/gi) || []).length;

  const tailText = paras.slice(-3).map((p) => p.text).join(' ');
  const genericAiEnding = /\b(?:in conclusion,?\s+(?:as we have seen|whether you choose|the future of)|ultimately,?\s+the best choice depends on your specific needs and preferences)\b/i.test(tailText);

  let score = 94;
  const findings = [];
  const highlightIds = [];

  if (readerYouCount === 0 && firstPersonCount === 0) {
    score -= 28;
    findings.push({
      auditId: paras[0]?.auditId || null,
      measured: '0 first-person ("I/we") AND 0 reader ("you") pronouns across entire post',
      expected: 'Direct human perspective ("I tested..." / "When you run...")',
      snippet: (paras[0]?.text || '').slice(0, 150),
      fix: 'Write from your real vantage point ("In my setup..." / "If you pass X, watch out for Y") instead of detached encyclopedia voice.'
    });
  } else if (firstPersonCount === 0) {
    score -= 14;
    findings.push({
      auditId: paras[0]?.auditId || null,
      measured: '0 first-person ("I/my/we/our") ownership cues',
      expected: 'Clear personal stake or recommendation',
      snippet: (paras[0]?.text || '').slice(0, 150),
      fix: 'Add your personal verdict: which approach you ship in production and why.'
    });
  }

  if (genericAiEnding) {
    const lastId = paras[paras.length - 1]?.auditId;
    if (lastId) highlightIds.push(lastId);
    score -= 18;
    findings.push({
      auditId: lastId || null,
      measured: 'Generic "best choice depends on your needs" non-ending',
      expected: 'Opinionated decision rule or concrete takeaway',
      snippet: tailText.slice(-160),
      fix: 'Replace "it depends on your needs" with your actual rule of thumb ("Pick X when..., pick Y when...").'
    });
  }

  score = clamp(score);
  const status = score >= 82 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  const socraticPrompts = [];
  if (status !== 'pass') {
    socraticPrompts.push(
      'If a friend asked you over coffee "Okay, which one do YOU actually use and why?", what would your 2-sentence honest answer be?'
    );
  }

  return {
    id: 'voice-reader-reflection',
    dimension: 'Human Voice & Anti-Slop',
    title: 'Reader Connection, Opinion & Closing Reflection',
    confidence: 'heuristic',
    status,
    score,
    weight: 14,
    summary:
      findings.length === 0
        ? `Grounded human presence (${firstPersonCount} author cue(s), ${readerYouCount} direct reader cue(s)).`
        : findings.map((f) => f.measured).join('; '),
    evidence: [
      `Author voice pronouns (I/my/we/our): ${firstPersonCount}`,
      `Direct reader connection (you/your): ${readerYouCount}`,
      genericAiEnding ? 'Closing paragraph uses fence-sitting AI recap.' : 'Closing avoids generic fence-sitting recap.'
    ],
    findings,
    highlightIds,
    fluffCuts: genericAiEnding ? ['Cut "ultimately depends on your specific needs" ending and state your real pick.'] : [],
    socraticPrompts,
    whyItMatters:
      'Readers come to an engineer\'s blog for lived judgment and reflection, not an impersonal Wikipedia summary that hedges every conclusion.',
    howToHumanize:
      findings.length === 0
        ? 'Your voice speaks directly from builder to builder.'
        : 'Inject your actual verdict (`[YOUR_TAKE]`): state what you chose, what surprised you, and what the reader should do Monday morning.',
    docRef: GOOGLE_DOCS.HELPFUL_SELF_ASSESS
  };
}

function checkSpecificityGrounding(snapshot, voiceMode) {
  const paras = snapshot.paragraphs || [];
  const fullText = paras.map((p) => p.text).join(' ');
  const codeAndTables = (snapshot.codeBlockCount || 0) + (snapshot.tableCount || 0);
  const extLinks = snapshot.externalMainLinks?.length || 0;

  if (voiceMode === 'non-english') {
    return {
      id: 'voice-specificity-grounding',
      dimension: 'Human Voice & Anti-Slop',
      title: 'Concrete Specificity vs. Weasel Authority Claims',
      confidence: 'deterministic',
      status: 'info',
      score: 90,
      weight: 10,
      summary: `English weasel-phrase checks paused for lang="${snapshot?.lang || 'non-en'}" (${codeAndTables} code/table block(s), ${extLinks} outbound link(s)).`,
      evidence: [`Technical proof blocks: ${snapshot.codeBlockCount || 0} code, ${snapshot.tableCount || 0} table(s), ${extLinks} outbound citation(s)`],
      findings: [],
      highlightIds: [],
      fluffCuts: [],
      socraticPrompts: [],
      whyItMatters: 'English weasel-claim patterns are paused on non-English pages.',
      howToHumanize: 'Keep grounding claims in concrete versions, examples, and primary links.',
      docRef: GOOGLE_DOCS.GEN_AI_FOCUS
    };
  }

  const weaselHits = [];
  const highlightIds = [];
  for (const p of paras) {
    const m = p.text.match(WEASEL_CLAIM_REGEX);
    if (m) {
      highlightIds.push(p.auditId);
      weaselHits.push({ auditId: p.auditId, phrase: m[0], snippet: p.text.slice(0, 155) });
    }
  }

  const versionMatches = fullText.match(/\bv?\d+\.\d+(?:\.\d+)?\b/g) || [];
  const metricMatches = fullText.match(/\b\d+(?:\.\d+)?(?:%|ms|s|kb|mb|gb|k\b|x\b)/gi) || [];

  let score = 84;
  if (versionMatches.length >= 1 || metricMatches.length >= 2) score += 8;
  if (codeAndTables >= 2 || extLinks >= 2) score += 6;
  score -= weaselHits.length * 16;

  if (voiceMode === 'index' || voiceMode === 'profile') {
    score = Math.max(score, 90);
  }

  score = clamp(score);
  const status = score >= 80 ? 'pass' : score >= 58 ? 'warn' : 'fail';

  const findings = weaselHits.slice(0, 4).map((w) => ({
    auditId: w.auditId,
    measured: `Uncited weasel phrase ("${w.phrase}")`,
    expected: 'Named primary source or concrete measurement',
    snippet: w.snippet,
    fix: `Link the exact study/spec/benchmark behind "${w.phrase}" or delete the vague appeal to authority.`
  }));

  return {
    id: 'voice-specificity-grounding',
    dimension: 'Human Voice & Anti-Slop',
    title: 'Concrete Specificity vs. Weasel Authority Claims',
    confidence: 'deterministic',
    status,
    score,
    weight: 10,
    summary:
      weaselHits.length === 0
        ? `Concrete grounding (${versionMatches.length} version(s), ${metricMatches.length} metric(s), ${codeAndTables} code/table block(s), 0 weasel claims).`
        : `Found ${weaselHits.length} vague "${weaselHits[0].phrase}" claim(s) lacking concrete attribution.`,
    evidence: [
      `Exact versions/numbers: ${versionMatches.length} version ref(s), ${metricMatches.length} unit metric(s)`,
      `Technical proof blocks: ${snapshot.codeBlockCount || 0} code, ${snapshot.tableCount || 0} table(s), ${extLinks} outbound citation(s)`,
      ...weaselHits.slice(0, 3).map((w) => `[Weasel claim: "${w.phrase}"] "${w.snippet}"`)
    ],
    findings,
    highlightIds,
    fluffCuts: weaselHits.slice(0, 3).map((w) => `Delete or cite "${w.phrase}" in: "${w.snippet}"`),
    socraticPrompts:
      weaselHits.length > 0
        ? ['Which exact changelog, RFC, or benchmark run proves this claim? Cite it or cut the sentence.']
        : [],
    whyItMatters:
      'LLMs bluff authority with "studies show" and "experts agree" while avoiding exact patch versions (`v2.4.1`) or real error names.',
    howToHumanize:
      weaselHits.length === 0
        ? 'Good specificity. Concrete versions, code, and numbers anchor trust.'
        : 'Replace vague "experts say" claims with the exact version you tested, a reproducible command, or a primary doc link.',
    docRef: GOOGLE_DOCS.GEN_AI_FOCUS
  };
}

/**
 * Runs all 6 deterministic Human Voice & Anti-Slop checks and assembles
 * Socratic [YOUR_TAKE] reflection prompts + fluff-cut recommendations.
 */
export function evaluateVoiceAndSlop(snapshot, options = {}) {
  const { pageType = 'article', voiceProfile = 'auto' } = options;
  const voiceMode = inferVoiceMode(snapshot, pageType, voiceProfile);

  const checks = [
    checkClichesAndAntithesis(snapshot, voiceMode),
    checkOutlineScaffolding(snapshot, voiceMode),
    checkBrochureVsFriction(snapshot, voiceMode),
    checkRhythmHooksAndSymmetry(snapshot, voiceMode),
    checkReaderReflection(snapshot, voiceMode),
    checkSpecificityGrounding(snapshot, voiceMode)
  ];

  let weightedSum = 0;
  let totalWeight = 0;
  for (const c of checks) {
    weightedSum += c.score * c.weight;
    totalWeight += c.weight;
  }

  let voiceScore = totalWeight > 0 ? clamp(weightedSum / totalWeight) : 0;
  const failCount = checks.filter((c) => c.status === 'fail').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const passCount = checks.filter((c) => c.status === 'pass').length;

  if (failCount >= 3) voiceScore = Math.min(voiceScore, 52);
  else if (failCount === 2) voiceScore = Math.min(voiceScore, 60);

  let voiceTier = 'authentic';
  let voiceLabel = 'Authentic Human Voice';
  let voiceSummary =
    'Reads like a real builder reflecting on lived work: direct claims, concrete friction, and zero synthetic filler.';

  if (voiceMode === 'non-english' && failCount === 0 && warnCount === 0) {
    voiceTier = 'info';
    voiceLabel = `Non-English (${snapshot?.lang || 'non-en'})`;
    voiceSummary =
      'English prose & cliché heuristics are paused for this language; structural checks (headings, paragraph length) still ran cleanly.';
  } else if (voiceMode === 'editorial-neutral' && failCount === 0 && warnCount === 0) {
    voiceLabel = 'Clean Editorial Voice';
    voiceSummary =
      'Clear third-person documentation/editorial prose with zero brochure hype, outline scaffolding, or weasel claims.';
  } else if (voiceScore < 62 || failCount >= 2) {
    voiceTier = 'slop';
    voiceLabel = 'Reads Like AI Brochure / Slop';
    voiceSummary =
      'Heavy textbook scaffolding, press-release hype, or zero personal friction. Readers will feel an impersonal AI draft.';
  } else if (voiceScore < 82 || failCount === 1 || warnCount >= 2) {
    voiceTier = 'mixed';
    voiceLabel = 'Needs Personal Voice & Cuts';
    voiceSummary =
      'Technically informative, but outline headings, brochure phrasing, or missing personal reflection flatten your voice.';
  }

  const fluffCuts = Array.from(new Set(checks.flatMap((c) => c.fluffCuts || []))).slice(0, 6);
  const socraticQuestions = Array.from(new Set(checks.flatMap((c) => c.socraticPrompts || []))).slice(0, 4);

  return {
    voiceMode,
    voiceScore,
    voiceTier,
    voiceLabel,
    voiceSummary,
    counts: { pass: passCount, warn: warnCount, fail: failCount },
    checks,
    fluffCuts,
    socraticQuestions
  };
}

/**
 * Builds a copy-ready Socratic + Cut-the-Fluff humanization scaffold in the author's
 * short-sentence Direct Builder Voice (using [YOUR_TAKE: ...] slots, never inventing fake stories).
 */
export function buildSocraticHumanizerPrompt(voiceAudit, snapshot) {
  const flagged = (voiceAudit?.checks || []).filter((c) => c.status === 'fail' || c.status === 'warn');
  const lines = [
    'You are a ruthless, human-first technical editor.',
    'Help me strip AI brochure fluff from this draft while keeping 100% of my real voice: short punchy sentences, plain verbs, concrete edge cases, and zero fake excitement.',
    '',
    '## Strict Anti-Slop Rules',
    '1. NEVER invent fake personal stories, fake emotions ("Honestly, this blew my mind!"), or fake benchmarks.',
    '2. Wherever personal judgment, lived debugging pain, or a production preference is needed, insert `[YOUR_TAKE: <specific question for me>]` on its own short line.',
    '3. Prefer cutting 30–40% of abstract words over rewording fluff. Replace Roman-numeral or "Executive Summary / A New Dawn" headings with concrete statements.',
    '4. Mix crisp 5–9 word anchor sentences between technical explanations (e.g., "The worker drafts the post. A human publishes it.").',
    '',
    `## Current Voice Diagnosis: ${voiceAudit.voiceScore}/100 (${voiceAudit.voiceLabel} · mode: ${voiceAudit.voiceMode})`
  ];

  if (voiceAudit.fluffCuts?.length) {
    lines.push('', '## Immediate Fluff to Cut or Compress');
    for (const cut of voiceAudit.fluffCuts) {
      lines.push(`- ${cut}`);
    }
  }

  if (voiceAudit.socraticQuestions?.length) {
    lines.push('', '## Socratic Questions for `[YOUR_TAKE]` Slots');
    voiceAudit.socraticQuestions.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q}`);
    });
  }

  if (flagged.length > 0) {
    lines.push('', '## Flagged Voice & Anti-Slop Findings');
    for (const check of flagged) {
      lines.push(`- **[${check.status.toUpperCase()}] ${check.title} (${check.score}/100):** ${check.summary}`);
      for (const f of (check.findings || []).slice(0, 3)) {
        lines.push(`  - Target: ${f.snippet} -> Fix: ${f.fix}`);
      }
    }
  }

  if (snapshot?.paragraphs?.length) {
    const headingsText = (snapshot.headings || []).map((h) => `${h.tag.toUpperCase()}: ${h.text}`).join('\n');
    const proseText = (snapshot.paragraphs || []).map((p) => p.text).join('\n\n').slice(0, 6000);
    const combined = [headingsText, proseText].filter(Boolean).join('\n\n');
    const fence = buildSafeCodeFence(combined, 'text');
    lines.push('', '## Current Headings & Prose', fence.open, combined, fence.close);
  }

  lines.push(
    '',
    '## Output Format',
    '1. **Cut Diff:** Exact sentences/headings to delete or compress.',
    '2. **Tightened Draft with `[YOUR_TAKE: ...]` Slots:** Rewritten only where flagged, preserving all code accuracy.'
  );

  return lines.join('\n');
}
