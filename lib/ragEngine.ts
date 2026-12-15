import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { RagScheme, RagSearchResult } from './types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory cache for parsed schemes from the ArthaAI_RAG dataset
let cachedSchemes: RagScheme[] | null = null;

// Stopwords to filter out for cleaner keyword matching
const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were', 'will',
  'with', 'what', 'which', 'who', 'how', 'when', 'where', 'why', 'can', 'i', 'get',
  'any', 'some', 'give', 'me', 'tell', 'about', 'find', 'help', 'show', 'please'
]);

/**
 * Loads the official government schemes dataset from the cloned ArthaAI_RAG project
 */
export function getSchemesDataset(): RagScheme[] {
  if (cachedSchemes && cachedSchemes.length > 0) {
    return cachedSchemes;
  }

  const possiblePaths = [
    path.resolve(process.cwd(), 'data/gov_myscheme_data.json'),
    path.resolve(__dirname, '../data/gov_myscheme_data.json'),
    '/tmp/arthaai_rag/gov-myscheme-dataset/gov_myscheme_data.json',
  ];

  let rawJson: string | null = null;
  for (const p of possiblePaths) {
    try {
      if (fs.existsSync(p)) {
        rawJson = fs.readFileSync(p, 'utf8');
        break;
      }
    } catch {
      // try next
    }
  }

  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      cachedSchemes = parsed.map((item: any, idx: number): RagScheme => ({
        id: item['Scheme Slug'] ? `scheme-${item['Scheme Slug']}` : `scheme-${idx}`,
        name: String(item['Scheme Name'] || '').trim(),
        slug: String(item['Scheme Slug'] || `slug-${idx}`).trim(),
        level: (item['Level'] || '').includes('State') ? 'State / UT Government' : 'Central Government',
        stateMinistry: String(item['State / UT / Ministry'] || '').trim(),
        applicationMode: String(item['Application Mode'] || 'Online & Offline').trim(),
        tags: Array.isArray(item['Tags / Categories'])
          ? item['Tags / Categories']
          : String(item['Tags / Categories'] || '')
              .split(/[,|;]/)
              .map((t) => t.trim())
              .filter(Boolean),
        description: String(item['Description'] || '').trim(),
        eligibilityCriteria: String(item['Eligibility Criteria'] || '').trim(),
        eligibilityGeneral: String(item['Eligibility (General)'] || '').trim(),
        exclusions: String(item['Exclusions / Ineligibility'] || '').trim(),
        benefits: String(item['Benefits'] || '').trim(),
        applicationProcess: String(item['Application Process'] || '').trim(),
        documentsRequired: String(item['Documents Required'] || '').trim(),
        faqs: String(item['Frequently Asked Questions (FAQs)'] || '').trim(),
        officialLink: String(item['Official Link'] || '').trim(),
        mySchemeUrl: String(item['MyScheme URL'] || '').trim(),
      }));

      console.log(`[ArthaAI_RAG] Loaded ${cachedSchemes?.length} authentic schemes from gov-myscheme-dataset.`);
      return cachedSchemes || [];
    } catch (err) {
      console.error('[ArthaAI_RAG] Failed to parse gov_myscheme_data.json:', err);
    }
  }

  // Fallback core schemes if file reading failed
  cachedSchemes = [
    {
      id: 'scheme-pm-kisan',
      name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
      slug: 'pm-kisan',
      level: 'Central Government',
      stateMinistry: 'Ministry of Agriculture and Farmers Welfare',
      applicationMode: 'Online',
      tags: ['Agriculture', 'DBT', 'Direct Benefit', 'Farmer Support', 'Income Support'],
      description: 'An income support scheme providing ₹6,000 per year in three equal installments of ₹2,000 directly into the bank accounts of all landholding farmer families.',
      eligibilityCriteria: 'All landholding farmer families with cultivable landholding in their names.',
      benefits: 'Direct financial transfer of ₹6,000 per year via Direct Benefit Transfer (DBT) directly into Aadhaar-linked accounts.',
      applicationProcess: 'Farmers can register online at the PM-KISAN portal or via local Common Service Centres (CSCs).',
      documentsRequired: 'Aadhaar Card, Land Record Details (RTC/Pahani), Active Bank Account Passbook.',
      officialLink: 'https://pmkisan.gov.in',
      mySchemeUrl: 'https://www.myscheme.gov.in/schemes/pmksn',
    },
    {
      id: 'scheme-ganga-kalyana',
      name: 'Ganga Kalyana Scheme',
      slug: 'ganga-kalyana',
      level: 'State / UT Government',
      stateMinistry: 'Karnataka',
      applicationMode: 'Offline & Online',
      tags: ['Irrigation', 'Borewell', 'Agriculture', 'Water Resources', 'Karnataka'],
      description: 'Provides irrigation facilities to small and marginal farmers belonging to backward classes and rural communities through open wells and borewells.',
      eligibilityCriteria: 'Small and marginal farmers residing in Karnataka with valid land ownership and caste certificate.',
      benefits: 'Subsidy of up to ₹3,50,000 for drilling borewells, pump energization, and water pipe installation.',
      applicationProcess: 'Apply through Seva Sindhu or KMDC portal with relevant land ownership certificates.',
      documentsRequired: 'Aadhaar, Caste and Income Certificate, RTC/Pahani land records, Bank Passbook copy.',
      officialLink: 'https://kmdc.karnataka.gov.in',
      mySchemeUrl: 'https://www.myscheme.gov.in/schemes/gks',
    },
  ];

  return cachedSchemes;
}

/**
 * Hybrid Scheme Retrieval & Ranking Algorithm
 * Modeled after `scheme_retriever.py` and `test_hybrid_retrieval.py` from mkmithun6459/ArthaAI_RAG
 */
export function searchAndRankSchemes({
  question,
  state = 'Karnataka',
  category,
  limit = 6,
}: {
  question: string;
  state?: string;
  category?: string;
  limit?: number;
}): RagSearchResult {
  const allSchemes = getSchemesDataset();
  const queryClean = (question || '').trim().toLowerCase();

  // Extract non-stop words
  const queryTokens = queryClean
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  // Category synonyms mapping for agricultural domains
  const categoryKeywords: Record<string, string[]> = {
    Agriculture: ['agri', 'crop', 'kisan', 'farmer', 'fertilizer', 'seed', 'soil', 'irrigation', 'pesticide'],
    Horticulture: ['horticulture', 'fruit', 'vegetable', 'plantation', 'polyhouse', 'drip', 'sapling', 'greenhouse'],
    Dairy: ['dairy', 'milk', 'cattle', 'cow', 'buffalo', 'fodder', 'milking', 'livestock', 'veterinary'],
    'Cattle Rearing': ['cattle', 'gokul', 'dairy', 'breed', 'veterinary', 'vaccination', 'livestock', 'mineral'],
    Poultry: ['poultry', 'broiler', 'layer', 'feed', 'chick', 'egg', 'bird', 'backyard poultry'],
    Fisheries: ['fisheries', 'fish', 'fingerling', 'pond', 'biofloc', 'aquaculture', 'trawler', 'boat'],
    Sericulture: ['sericulture', 'silk', 'chawki', 'mulberry', 'cocoon', 'worm', 'weaving', 'silk samagra'],
  };

  const domainKeywords = category && categoryKeywords[category] ? categoryKeywords[category] : [];

  const scoredSchemes = allSchemes.map((scheme) => {
    const nameLower = scheme.name.toLowerCase();
    const descLower = scheme.description.toLowerCase();
    const eligLower = scheme.eligibilityCriteria.toLowerCase();
    const benLower = scheme.benefits.toLowerCase();
    const tagsLower = scheme.tags.join(' ').toLowerCase();
    const stateLower = scheme.stateMinistry.toLowerCase();
    const levelLower = scheme.level.toLowerCase();

    let keywordHits = 0;
    const matchedKeywords: string[] = [];
    let score = 0;

    // 1. Keyword Hit Calculations
    for (const token of queryTokens) {
      let tokenHit = false;
      if (nameLower.includes(token)) {
        score += 3.5;
        keywordHits += 2;
        tokenHit = true;
      }
      if (tagsLower.includes(token)) {
        score += 2.5;
        keywordHits += 1;
        tokenHit = true;
      }
      if (benLower.includes(token)) {
        score += 2.0;
        keywordHits += 1;
        tokenHit = true;
      }
      if (eligLower.includes(token)) {
        score += 1.5;
        keywordHits += 1;
        tokenHit = true;
      }
      if (descLower.includes(token)) {
        score += 1.0;
        tokenHit = true;
      }
      if (tokenHit && !matchedKeywords.includes(token)) {
        matchedKeywords.push(token);
      }
    }

    // Exact query phrase presence bonus
    if (queryClean.length > 5 && (nameLower.includes(queryClean) || benLower.includes(queryClean))) {
      score += 4.0;
      keywordHits += 3;
    }

    // 2. Farmer Category Domain Affinity
    if (domainKeywords.length > 0) {
      for (const kw of domainKeywords) {
        if (nameLower.includes(kw) || tagsLower.includes(kw)) {
          score += 1.5;
          keywordHits += 1;
          if (!matchedKeywords.includes(kw)) matchedKeywords.push(kw);
        } else if (benLower.includes(kw) || descLower.includes(kw)) {
          score += 0.8;
        }
      }
    }

    // 3. State & Central Filtering Logic from ArthaAI_RAG
    const targetState = (state || 'Karnataka').toLowerCase();
    const isStateMatch = stateLower.includes(targetState) || targetState.includes(stateLower);
    const isCentral = levelLower.includes('central');

    if (isStateMatch) {
      score += 2.5; // State Ministry Priority as in scheme_retriever.py
    } else if (isCentral) {
      score += 1.8; // Central schemes are valid for all Indian citizens
    } else if (targetState !== 'all' && targetState !== 'india') {
      // Different state - downweight slightly
      score -= 2.0;
    }

    return {
      scheme,
      score: Math.max(0, Math.round(score * 10) / 10),
      keywordHits,
      matchedKeywords,
    };
  });

  // Filter out schemes with 0 hits if query tokens were provided
  let filtered = scoredSchemes;
  if (queryTokens.length > 0) {
    filtered = scoredSchemes.filter((item) => item.keywordHits > 0 || item.score > 2.5);
  }

  // Sort descending by score, tie-breaking by keywordHits
  filtered.sort((a, b) => b.score - a.score || b.keywordHits - a.keywordHits);

  // Take top results
  const topResults = filtered.slice(0, limit);

  // Highest score for normalized percentage
  const maxScore = topResults.length > 0 ? Math.max(topResults[0].score, 1) : 1;

  const rankedSchemes: RagScheme[] = topResults.map((item, index) => {
    const matchPercent = Math.min(99, Math.max(50, Math.round((item.score / maxScore) * 100)));
    return {
      ...item.scheme,
      rank: index + 1,
      score: item.score,
      matchPercent,
      keywordHits: item.keywordHits,
      matchedKeywords: item.matchedKeywords,
    };
  });

  return {
    question,
    state,
    category,
    count: rankedSchemes.length,
    schemes: rankedSchemes,
    source: 'ArthaAI_RAG (myScheme Indian Government Database)',
    timestamp: new Date().toISOString(),
  };
}

/**
 * Builds grounded RAG prompt context for the Gemini AI Rural Financial Copilot
 */
export function buildRagPromptContext(question: string, state: string, category: string): {
  contextText: string;
  topSchemes: RagScheme[];
} {
  const result = searchAndRankSchemes({
    question,
    state,
    category,
    limit: 3,
  });

  if (result.schemes.length === 0) {
    return {
      contextText: 'No specific scheme matched. Fall back to standard PM-KISAN guidelines.',
      topSchemes: [],
    };
  }

  const contextText = result.schemes
    .map(
      (s, idx) =>
        `Scheme #${idx + 1}: ${s.name} (${s.level} - ${s.stateMinistry})
- Benefit: ${s.benefits}
- Eligibility: ${s.eligibilityCriteria}
- Required Documents: ${s.documentsRequired || 'Aadhaar, Land Records (RTC/Pahani), Bank Account Passbook'}
- Application Process: ${s.applicationProcess || 'Online via official portal'}
- Official Portal: ${s.officialLink}
- myScheme URL: ${s.mySchemeUrl}`
    )
    .join('\n\n');

  return {
    contextText,
    topSchemes: result.schemes,
  };
}
