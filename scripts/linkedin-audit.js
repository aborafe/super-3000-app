#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ACTION_VERBS = new Set([
  'built',
  'delivered',
  'launched',
  'optimized',
  'improved',
  'reduced',
  'increased',
  'scaled',
  'led',
  'managed',
  'developed',
  'implemented',
  'automated',
  'created',
  'designed',
  'engineered',
  'shipped',
  'analyzed',
  'solved',
  'refactored',
  'قاد',
  'طورت',
  'طوّرت',
  'حسنت',
  'حسّنت',
  'زودت',
  'زادت',
  'قللت',
  'خفّضت',
  'نفذت',
  'نفّذت',
  'أدرت',
  'انشأت',
  'أنشأت',
  'بنيت',
  'صممت',
  'صمّمت',
]);

function readArg(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1) {
    return undefined;
  }
  const value = process.argv[index + 1];
  if (!value || value.startsWith('--')) {
    return undefined;
  }
  return value;
}

function hasFlag(flag) {
  return process.argv.includes(flag);
}

function toArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return [value];
}

function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function countWords(value) {
  const text = normalizeText(value);
  if (!text) return 0;
  return text.split(' ').filter(Boolean).length;
}

function keywordTokens(text) {
  return normalizeText(text)
    .toLowerCase()
    .split(/[^a-zA-Z0-9\u0600-\u06FF]+/)
    .filter((t) => t && t.length >= 3);
}

function includesAny(text, terms) {
  const lower = normalizeText(text).toLowerCase();
  return terms.some((term) => lower.includes(term.toLowerCase()));
}

function countMetricsMentions(text) {
  const raw = String(text || '');
  const matches = raw.match(/(\d+%|\d+\+|[$€£]\s?\d+|\d+\s?(k|m|b)|\d{2,})/gi);
  return matches ? matches.length : 0;
}

function bulletListFromExperience(exp) {
  if (!exp || typeof exp !== 'object') return [];
  const bullets = [];

  for (const item of toArray(exp.bullets)) {
    const value = normalizeText(item);
    if (value) bullets.push(value);
  }

  if (!bullets.length && exp.description) {
    const lines = String(exp.description)
      .split('\n')
      .map((line) => line.replace(/^[\-\*\u2022]\s*/, '').trim())
      .filter(Boolean);
    for (const line of lines) bullets.push(line);
  }

  return bullets;
}

function scoreHeadline(profile) {
  const headline = normalizeText(profile.headline);
  const targetRole = normalizeText(profile.target_role || profile.targetRole);
  const words = countWords(headline);
  const chars = headline.length;
  const targetKeywords = keywordTokens(targetRole);
  const covered = targetKeywords.filter((k) => headline.toLowerCase().includes(k)).length;
  const keywordCoverage = targetKeywords.length ? covered / targetKeywords.length : 0;

  let score = 0;
  const issues = [];
  const improvements = [];

  if (!headline) {
    issues.push('العنوان `Headline` فارغ.');
    improvements.push('اكتب عنوانًا مباشرًا يوضح الدور + التخصص + القيمة.');
    return { score: 0, issues, improvements, stats: { chars: 0, words: 0 } };
  }

  if (chars >= 80 && chars <= 220) score += 30;
  else if (chars >= 50 && chars < 80) score += 20;
  else if (chars > 220) score += 10;
  else score += 12;

  if (/[\|\-•]/.test(headline)) score += 10;
  if (countMetricsMentions(headline) > 0) score += 15;
  if (includesAny(headline, ['b2b', 'api', 'react', 'laravel', 'next.js', 'mobile', 'backend', 'frontend'])) score += 10;

  score += Math.round(keywordCoverage * 25);

  if (chars < 60) {
    issues.push('العنوان قصير نسبيًا ولا يشرح عرض القيمة بوضوح.');
    improvements.push('اجعله بين 80 و140 حرفًا لزيادة الوضوح في البحث.');
  }
  if (chars > 220) {
    issues.push('العنوان يتجاوز الحد المناسب وقد يتم قصّه.');
    improvements.push('اختصر العنوان إلى 220 حرفًا كحد أقصى.');
  }
  if (keywordCoverage < 0.5 && targetKeywords.length > 0) {
    issues.push('الكلمات المفتاحية للدور المستهدف ضعيفة في العنوان.');
    improvements.push('أضف كلمات الدور المستهدف داخل العنوان نفسه.');
  }
  if (!/[\|\-•]/.test(headline)) {
    improvements.push('استخدم فواصل مثل `|` لتنظيم العنوان: Role | Domain | Outcome');
  }
  if (countMetricsMentions(headline) === 0) {
    improvements.push('أضف رقمًا أو نتيجة مختصرة داخل العنوان (مثل +30%، 50+ مشروع...).');
  }

  return { score: Math.min(score, 100), issues, improvements, stats: { chars, words, keywordCoverage } };
}

function scoreAbout(profile) {
  const about = normalizeText(profile.about);
  const chars = about.length;
  const words = countWords(about);
  const targetRole = normalizeText(profile.target_role || profile.targetRole);
  const targetKeywords = keywordTokens(targetRole);
  const covered = targetKeywords.filter((k) => about.toLowerCase().includes(k)).length;
  const keywordCoverage = targetKeywords.length ? covered / targetKeywords.length : 0;

  let score = 0;
  const issues = [];
  const improvements = [];

  if (!about) {
    issues.push('قسم `About` فارغ.');
    improvements.push('أضف `About` من 4 إلى 8 أسطر: من أنت، ماذا تقدم، إنجازات رقمية، دعوة للتواصل.');
    return { score: 0, issues, improvements, stats: { chars: 0, words: 0 } };
  }

  if (chars >= 450 && chars <= 2200) score += 30;
  else if (chars >= 250 && chars < 450) score += 20;
  else if (chars > 2200 && chars <= 2600) score += 15;
  else score += 10;

  if (countMetricsMentions(about) > 0) score += 20;
  if (includesAny(about, ['تواصل', 'تواصل معي', 'message me', 'dm', 'email'])) score += 10;
  if (includesAny(about, ['problem', 'مشاكل', 'نتائج', 'impact', 'business', 'value'])) score += 10;
  score += Math.round(keywordCoverage * 20);

  const paragraphLike = about.split(/[\.\!\؟\n]/).filter((s) => normalizeText(s)).length;
  if (paragraphLike >= 4) score += 10;

  if (chars < 300) {
    issues.push('قسم About قصير جدًا.');
    improvements.push('ارفعه إلى 450+ حرف مع قصة واضحة ونتائج قابلة للقياس.');
  }
  if (chars > 2600) {
    issues.push('قسم About أطول من الحد الأقصى في LinkedIn.');
    improvements.push('اختصر النص إلى 2600 حرف كحد أقصى.');
  }
  if (countMetricsMentions(about) === 0) {
    issues.push('لا توجد نتائج رقمية في About.');
    improvements.push('أضف أرقامًا واضحة: نسبة تحسين، عدد مستخدمين، حجم مبيعات...');
  }
  if (!includesAny(about, ['تواصل', 'message', 'dm', 'email'])) {
    improvements.push('اختم About بدعوة مباشرة للتواصل.');
  }

  return { score: Math.min(score, 100), issues, improvements, stats: { chars, words, keywordCoverage } };
}

function scoreExperience(profile) {
  const experiences = toArray(profile.experiences).filter((e) => e && typeof e === 'object');
  let score = 0;
  const issues = [];
  const improvements = [];

  if (!experiences.length) {
    issues.push('لا توجد خبرات عملية مضافة.');
    improvements.push('أضف الخبرات بترتيب زمني مع مسؤوليات ونتائج لكل وظيفة.');
    return { score: 0, issues, improvements, stats: { items: 0, bullets: 0, metrics: 0 } };
  }

  let totalBullets = 0;
  let totalMetrics = 0;
  let actionVerbCount = 0;
  let weakEntries = 0;

  for (const exp of experiences) {
    const title = normalizeText(exp.title);
    const company = normalizeText(exp.company);
    const bullets = bulletListFromExperience(exp);
    totalBullets += bullets.length;

    const expText = [exp.description, ...bullets].filter(Boolean).join(' ');
    const metrics = countMetricsMentions(expText);
    totalMetrics += metrics;

    if (title && company) score += 8;
    else weakEntries += 1;

    if (bullets.length >= 3) score += 8;
    else if (bullets.length >= 1) score += 4;
    else weakEntries += 1;

    const hasAction = bullets.some((b) => {
      const token = keywordTokens(b)[0];
      return token && ACTION_VERBS.has(token);
    });

    if (hasAction) {
      score += 4;
      actionVerbCount += 1;
    }
    if (metrics > 0) score += 4;
  }

  if (experiences.length >= 3) score += 12;
  else if (experiences.length === 2) score += 8;
  else score += 4;

  if (totalMetrics >= experiences.length) score += 10;
  if (totalBullets >= experiences.length * 3) score += 10;
  if (actionVerbCount >= Math.ceil(experiences.length * 0.6)) score += 8;

  if (weakEntries > 0) {
    issues.push(`هناك ${weakEntries} خبرات بدون تفاصيل كافية (عنوان/شركة/وصف قوي).`);
  }
  if (totalBullets < experiences.length * 2) {
    issues.push('وصف الخبرات مختصر جدًا في بعض الوظائف.');
    improvements.push('لكل خبرة اكتب 3-5 نقاط إنجاز تبدأ بفعل قوي.');
  }
  if (totalMetrics === 0) {
    issues.push('لا توجد أرقام تأثير داخل الخبرات.');
    improvements.push('أضف نتائج رقمية في كل خبرة (نسبة نمو، وقت توفير، حجم مبيعات...).');
  }
  if (actionVerbCount < Math.ceil(experiences.length * 0.5)) {
    improvements.push('ابدأ النقاط بأفعال إنجاز مثل: Built / Led / Optimized / طورت / حسنت.');
  }

  return {
    score: Math.min(score, 100),
    issues,
    improvements,
    stats: {
      items: experiences.length,
      bullets: totalBullets,
      metrics: totalMetrics,
      actionVerbCount,
    },
  };
}

function scoreCompleteness(profile) {
  const skills = toArray(profile.skills).map((s) => normalizeText(s)).filter(Boolean);
  const education = toArray(profile.education).filter(Boolean);
  const certifications = toArray(profile.certifications).filter(Boolean);
  const featured = toArray(profile.featured).filter(Boolean);
  const languages = toArray(profile.languages).filter(Boolean);

  let score = 0;
  const issues = [];
  const improvements = [];

  if (normalizeText(profile.location)) score += 10;
  else issues.push('الموقع الجغرافي غير مضاف.');

  if (normalizeText(profile.industry)) score += 10;
  else issues.push('الصناعة `Industry` غير محددة.');

  if (normalizeText(profile.custom_url)) score += 10;
  else improvements.push('خصص رابط LinkedIn العام (custom URL) ليكون مهنيًا وسهل المشاركة.');

  if (skills.length >= 25) score += 25;
  else if (skills.length >= 15) score += 18;
  else if (skills.length >= 8) score += 10;
  else {
    score += 4;
    issues.push('عدد المهارات منخفض.');
    improvements.push('أضف 20-30 مهارة مرتبطة بالدور المستهدف ورتّب أهم 3 في الأعلى.');
  }

  if (education.length > 0) score += 10;
  else improvements.push('أضف قسم التعليم حتى لو كان مختصرًا.');

  if (certifications.length > 0) score += 10;
  else improvements.push('أضف شهادات أو دورات معتمدة تدعم التخصص.');

  if (featured.length > 0) score += 15;
  else {
    issues.push('قسم Featured فارغ.');
    improvements.push('أضف 2-4 عناصر في Featured (مشروع، دراسة حالة، بوست تقني، رابط GitHub).');
  }

  if (languages.length > 0) score += 10;
  else improvements.push('أضف اللغات ومستوى كل لغة.');

  return {
    score: Math.min(score, 100),
    issues,
    improvements,
    stats: {
      skills: skills.length,
      education: education.length,
      certifications: certifications.length,
      featured: featured.length,
      languages: languages.length,
    },
  };
}

function buildSuggestedHeadline(profile) {
  const role = normalizeText(profile.target_role || profile.targetRole || profile.current_role || 'Software Engineer');
  const domains = toArray(profile.top_domains).map((d) => normalizeText(d)).filter(Boolean);
  const core = domains.slice(0, 2).join(' & ');
  const value = normalizeText(profile.value_statement || 'Helping businesses ship reliable digital products faster');
  const metric = normalizeText(profile.signature_metric || '');

  const parts = [role];
  if (core) parts.push(core);
  if (metric) parts.push(metric);
  parts.push(value);

  return parts.join(' | ').slice(0, 220);
}

function buildSuggestedAbout(profile) {
  const name = normalizeText(profile.name || 'I');
  const role = normalizeText(profile.target_role || profile.targetRole || 'Software Engineer');
  const years = normalizeText(profile.years_experience || '');
  const industries = toArray(profile.industries).map((x) => normalizeText(x)).filter(Boolean);
  const strengths = toArray(profile.core_strengths).map((x) => normalizeText(x)).filter(Boolean);
  const wins = toArray(profile.key_achievements).map((x) => normalizeText(x)).filter(Boolean);
  const cta = normalizeText(profile.contact_cta || 'Open to collaboration on high-impact products.');

  const firstLine = years
    ? `${name} - ${role} with ${years} years of hands-on delivery.`
    : `${name} - ${role} focused on business impact and scalable delivery.`;

  const industryLine = industries.length
    ? `Worked across ${industries.slice(0, 3).join(', ')} industries.`
    : 'Experienced in building production-ready web and mobile systems.';

  const strengthLine = strengths.length
    ? `Core strengths: ${strengths.slice(0, 5).join(', ')}.`
    : 'Core strengths: architecture, product delivery, and measurable optimization.';

  const winsLine = wins.length
    ? `Recent outcomes: ${wins.slice(0, 3).join(' | ')}`
    : 'Recent outcomes: improved delivery speed, reduced incidents, and higher conversion.';

  return [firstLine, industryLine, strengthLine, winsLine, cta].join('\n');
}

function uniqueList(values) {
  const seen = new Set();
  const out = [];
  for (const value of values) {
    const key = normalizeText(value);
    if (!key) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

function sortByPriority(recommendations) {
  const scored = recommendations.map((item) => {
    let priority = 1;
    if (item.includes('فارغ') || item.includes('لا توجد')) priority = 4;
    else if (item.includes('ضعيف') || item.includes('منخفض') || item.includes('قصير')) priority = 3;
    else if (item.includes('أضف') || item.includes('اكتب')) priority = 2;
    return { item, priority };
  });

  return scored.sort((a, b) => b.priority - a.priority).map((x) => x.item);
}

function buildReport(profile, sections) {
  const totalScore = Math.round(
    sections.headline.score * 0.25 +
      sections.about.score * 0.25 +
      sections.experience.score * 0.35 +
      sections.completeness.score * 0.15
  );

  const allIssues = uniqueList([
    ...sections.headline.issues,
    ...sections.about.issues,
    ...sections.experience.issues,
    ...sections.completeness.issues,
  ]);

  const allImprovements = sortByPriority(
    uniqueList([
      ...sections.headline.improvements,
      ...sections.about.improvements,
      ...sections.experience.improvements,
      ...sections.completeness.improvements,
    ])
  );

  const mustDo = allImprovements.slice(0, 10);

  const reportLines = [];
  reportLines.push('LinkedIn Profile Audit Report');
  reportLines.push(`Generated: ${new Date().toISOString()}`);
  reportLines.push('');
  reportLines.push('Profile Summary');
  reportLines.push(`- Name: ${normalizeText(profile.name) || '(not provided)'}`);
  reportLines.push(`- Target Role: ${normalizeText(profile.target_role || profile.targetRole) || '(not provided)'}`);
  reportLines.push(`- Overall Score: ${totalScore}/100`);
  reportLines.push('');
  reportLines.push('Section Scores');
  reportLines.push(`- Headline: ${sections.headline.score}/100`);
  reportLines.push(`- About: ${sections.about.score}/100`);
  reportLines.push(`- Experience: ${sections.experience.score}/100`);
  reportLines.push(`- Completeness: ${sections.completeness.score}/100`);
  reportLines.push('');
  reportLines.push('Critical Findings');
  if (!allIssues.length) {
    reportLines.push('- No critical gaps detected from provided data.');
  } else {
    for (const issue of allIssues) {
      reportLines.push(`- ${issue}`);
    }
  }

  reportLines.push('');
  reportLines.push('Mandatory Improvements (Prioritized)');
  if (!mustDo.length) {
    reportLines.push('- Keep profile active by posting and collecting recommendations.');
  } else {
    for (let i = 0; i < mustDo.length; i += 1) {
      reportLines.push(`${i + 1}. ${mustDo[i]}`);
    }
  }

  reportLines.push('');
  reportLines.push('Suggested Headline (Draft)');
  reportLines.push(`- ${buildSuggestedHeadline(profile)}`);
  reportLines.push('');
  reportLines.push('Suggested About (Draft)');
  reportLines.push(buildSuggestedAbout(profile));
  reportLines.push('');
  reportLines.push('Input Stats');
  reportLines.push(`- Headline chars: ${sections.headline.stats.chars || 0}`);
  reportLines.push(`- About chars: ${sections.about.stats.chars || 0}`);
  reportLines.push(`- Experience entries: ${sections.experience.stats.items || 0}`);
  reportLines.push(`- Experience bullets: ${sections.experience.stats.bullets || 0}`);
  reportLines.push(`- Skills count: ${sections.completeness.stats.skills || 0}`);
  reportLines.push('');
  reportLines.push('Note');
  reportLines.push('- This audit is based only on the provided file content, not live LinkedIn scraping.');

  return reportLines.join('\n');
}

function parseJsonInput(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Input must be a JSON object.');
    }
    return data;
  } catch (error) {
    console.error(`Failed to parse input file: ${filePath}`);
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

function printUsage() {
  console.log('Usage: npm run linkedin:audit -- --input .\\linkedin-profile.json [--out .\\linkedin-audit-report.txt]');
  console.log('');
  console.log('Required:');
  console.log('  --input    Path to profile JSON data');
  console.log('');
  console.log('Optional:');
  console.log('  --out      Path to output report file');
  console.log('  --print    Print report to terminal (default: true)');
  console.log('');
  console.log('Template: scripts/linkedin-profile.template.json');
}

function main() {
  if (hasFlag('--help') || hasFlag('-h')) {
    printUsage();
    process.exit(0);
  }

  const inputPathArg = readArg('--input');
  if (!inputPathArg) {
    printUsage();
    process.exit(1);
  }

  const cwd = process.cwd();
  const inputPath = path.resolve(cwd, inputPathArg);
  const outputPath = path.resolve(cwd, readArg('--out') || '.\\linkedin-audit-report.txt');
  const shouldPrint = !['0', 'false', 'no', 'off'].includes(String(readArg('--print') || 'true').toLowerCase());

  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    process.exit(1);
  }

  const profile = parseJsonInput(inputPath);
  const sections = {
    headline: scoreHeadline(profile),
    about: scoreAbout(profile),
    experience: scoreExperience(profile),
    completeness: scoreCompleteness(profile),
  };

  const report = buildReport(profile, sections);
  fs.writeFileSync(outputPath, report, 'utf8');

  console.log(`Audit report written to: ${outputPath}`);
  if (shouldPrint) {
    console.log('\n==============================\n');
    console.log(report);
  }
}

main();
