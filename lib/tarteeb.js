'use strict';

// The rules for renaming a pile of files into one ordered series: what the new
// names are, and what would go wrong if they were applied.

const ILLEGAL = /[\\/:*?"<>|]/g;

function cleanPrefix(raw) {
  return String(raw == null ? '' : raw)
    .replace(ILLEGAL, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalise(options) {
  const raw = options || {};
  const startNumber = Number.isFinite(Number(raw.startNumber)) ? Math.floor(Number(raw.startNumber)) : 1;
  const pad = Number.isFinite(Number(raw.pad)) ? Math.min(6, Math.max(1, Math.floor(Number(raw.pad)))) : 2;
  return {
    prefix: cleanPrefix(raw.prefix),
    separator: raw.separator == null ? '-' : String(raw.separator).replace(ILLEGAL, ''),
    startNumber: startNumber < 0 ? 0 : startNumber,
    pad,
    keepExtension: raw.keepExtension !== false,
    sortBy: ['name', 'date', 'size'].includes(raw.sortBy) ? raw.sortBy : 'name',
    lowerCaseExtension: raw.lowerCaseExtension === true,
  };
}

function extensionOf(name) {
  const dot = String(name).lastIndexOf('.');
  if (dot <= 0) return '';
  return String(name).slice(dot);
}

function sorted(files, sortBy) {
  const list = files.slice();
  if (sortBy === 'date') {
    list.sort((a, b) => new Date(a.modifiedAt || 0) - new Date(b.modifiedAt || 0));
  } else if (sortBy === 'size') {
    list.sort((a, b) => Number(b.size || 0) - Number(a.size || 0));
  } else {
    list.sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  }
  return list;
}

function buildName(options, number, originalName) {
  const padded = String(number).padStart(options.pad, '0');
  const head = options.prefix ? options.prefix + options.separator : '';
  let extension = options.keepExtension ? extensionOf(originalName) : '';
  if (extension && options.lowerCaseExtension) extension = extension.toLowerCase();
  return head + padded + extension;
}

// files: [{ name, size, modifiedAt }]
// Returns { renames: [{ from, to }], warnings: [string] }
function planRename(files, options) {
  const settings = normalise(options);
  const warnings = [];
  const renames = [];

  if (!Array.isArray(files) || files.length === 0) {
    return { renames, warnings };
  }
  if (!settings.prefix) {
    warnings.push('مفيش اسم قبل الرقم، فالملفات هتتسمى بأرقام لوحدها.');
  }

  const ordered = sorted(files, settings.sortBy);
  const taken = new Set(files.map((file) => String(file.name)));

  // Every file gets its own number, so two planned names cannot collide with
  // each other; what can collide is a planned name with a file that is staying
  // where it is.
  ordered.forEach((file, index) => {
    const target = buildName(settings, settings.startNumber + index, file.name);
    if (taken.has(target) && target !== String(file.name)) {
      warnings.push(`الاسم "${target}" موجود أصلاً في الفولدر.`);
    }
    renames.push({ from: String(file.name), to: target });
  });

  return { renames, warnings };
}

function summary(plan) {
  const changed = plan.renames.filter((row) => row.from !== row.to).length;
  return { total: plan.renames.length, changed, warnings: plan.warnings.length };
}

const api = { cleanPrefix, normalise, extensionOf, planRename, summary };

// Works both ways: require() from the Electron renderer and node tests, or a
// plain <script> tag on the published preview page.
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.tarteeb = api;
