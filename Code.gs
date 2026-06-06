//// Settings \\
var PAGE_SIZE = 20;
var EMAIL_FROM_FILTER = 'from:noreply@bandcamp.com';
var DEFAULT_SUBJECT_TEXT = 'New release from';
var SUBJECT_TEXT_SETTING_KEY = 'subject_text';
var EMAIL_URL_REGEX = /<a\s+href="([^?]+)\?from/;
var HTML_ID_REGEX = /(?<="name":"item_id","value":)\d+/;
var HTML_TYPE_REGEX = /(?<="name":"item_type","value":")\w(?=")/;
var CACHE_TTL_SECONDS = 21600; // 6 hours

//// Main function \\

function doGet() {
  var html = HtmlService.createTemplateFromFile('index').evaluate();
  return html.setTitle('Bandcamp Inbox Player').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Loads one page of embeds and returns payload for infinite scrolling.
 * @param {number} start Thread offset.
 * @param {number} count Number of threads to scan.
 * @return {{html: string, nextStart: number, hasMore: boolean}}
 */
function loadEmailsPage(start, count) {
  start = Number(start) || 0;
  count = Number(count) || PAGE_SIZE;

  var page = bandcampEmailScraper(start, count);
  var playerHTML = page.items
    .map(function(item) {
      return generatePlayer(item.type, item.id);
    })
    .filter(Boolean)
    .join('');

  return {
    html: playerHTML,
    nextStart: start + count,
    hasMore: page.hasMore
  };
}

function getSettings() {
  return {
    subjectText: getSubjectText_()
  };
}

function saveSettings(settings) {
  var subjectText = settings && settings.subjectText ? String(settings.subjectText).trim() : '';
  if (!subjectText) {
    subjectText = DEFAULT_SUBJECT_TEXT;
  }

  var userProps = PropertiesService.getUserProperties();
  userProps.setProperty(SUBJECT_TEXT_SETTING_KEY, subjectText);

  return {
    ok: true,
    subjectText: subjectText
  };
}

function bandcampEmailScraper(start, numberBandcampEmails) {
  var searchQuery = buildSearchQuery_();
  var threads = GmailApp.search(searchQuery, start, numberBandcampEmails);
  if (!threads.length) {
    return { items: [], hasMore: false };
  }

  var urls = [];
  var seenUrls = Object.create(null);

  threads.forEach(function(thread) {
    var messages = thread.getMessages();
    if (!messages.length) return;

    // Most threads contain one mail; newest is enough and avoids extra parsing.
    var body = messages[messages.length - 1].getBody();
    var url = extractURL(body);
    if (url && !seenUrls[url]) {
      seenUrls[url] = true;
      urls.push(url);
    }
  });

  var items = fetchAndParseItems(urls);
  return {
    items: items,
    hasMore: threads.length === numberBandcampEmails
  };
}

function extractURL(body) {
  var match = body.match(EMAIL_URL_REGEX);
  return match ? match[1].trim() : null;
}

function fetchAndParseItems(urls) {
  if (!urls.length) return [];

  var cache = CacheService.getScriptCache();
  var items = [];
  var fetchUrls = [];

  urls.forEach(function(url) {
    var key = cacheKey(url);
    var cached = cache.get(key);
    if (cached) {
      var parsedCached = JSON.parse(cached);
      if (parsedCached && parsedCached.id && parsedCached.type) {
        items.push(parsedCached);
      }
    } else {
      fetchUrls.push(url);
    }
  });

  if (!fetchUrls.length) {
    return uniqueItems(items);
  }

  var fetchedItems = [];
  var requests = fetchUrls.map(function(url) {
    return { url: url, muteHttpExceptions: true };
  });
  try {
    var responses = UrlFetchApp.fetchAll(requests);
    responses.forEach(function(res, i) {
      if (res.getResponseCode() >= 400) return;
      var html = res.getContentText();
      var item = parseItemFromHtml(html);
      if (item) {
        fetchedItems.push(item);
        cache.put(cacheKey(fetchUrls[i]), JSON.stringify(item), CACHE_TTL_SECONDS);
      }
    });
  } catch (e) {
    console.error('Error fetching Bandcamp pages: ' + e);
  }

  return uniqueItems(items.concat(fetchedItems));
}

function parseItemFromHtml(html) {
  var matchID = html.match(HTML_ID_REGEX);
  var matchType = html.match(HTML_TYPE_REGEX);
  if (!(matchID && matchType)) return null;
  return { id: matchID[0], type: matchType[0] };
}

function uniqueItems(items) {
  var seen = Object.create(null);
  return items.filter(function(item) {
    var key = item.type + ':' + item.id;
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}

function cacheKey(url) {
  return 'bc:' + Utilities.base64EncodeWebSafe(url).slice(0, 200);
}

function getSubjectText_() {
  var userProps = PropertiesService.getUserProperties();
  var subjectText = userProps.getProperty(SUBJECT_TEXT_SETTING_KEY);
  return subjectText && subjectText.trim() ? subjectText.trim() : DEFAULT_SUBJECT_TEXT;
}

function buildSearchQuery_() {
  var safeSubject = getSubjectText_().replace(/"/g, '\\"');
  return EMAIL_FROM_FILTER + ' subject:"' + safeSubject + '"';
}

function generatePlayer(itemType, itemID) {
  if (!itemID || !itemType) return null;
  var type = itemType === 't' ? 'track=' : 'album=';
  return `<article class="player-card"><iframe class="bandcamp-player" style="border:0;" loading="lazy" src="https://bandcamp.com/EmbeddedPlayer/${type}${itemID}/size=large/bgcol=ffffff/linkcol=0687f5/artwork=small/transparent=true/" seamless></iframe></article>`;
}