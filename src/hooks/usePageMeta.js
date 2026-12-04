import { useEffect } from 'react';
import { SITE_CONFIG } from '../config/site';
import { LOGOS } from '../config/logos';

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertOrgJsonLd() {
  const id = 'yfvb-org-schema';
  let script = document.getElementById(id);
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.name,
    email: SITE_CONFIG.email,
    url: SITE_CONFIG.siteUrl,
  });
}

export function usePageMeta({ title, description, path = '/' }) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | ${SITE_CONFIG.name}`
      : SITE_CONFIG.name;
    const metaDesc = description || SITE_CONFIG.description;
    const canonicalUrl = `${SITE_CONFIG.siteUrl}${path === '/' ? '' : path}`;
    const ogImage = LOGOS.ogImage
      ? `${SITE_CONFIG.siteUrl}${LOGOS.ogImage}`
      : '';

    document.title = fullTitle;

    upsertMeta('name', 'description', metaDesc);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', SITE_CONFIG.name);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', metaDesc);
    upsertMeta('property', 'og:url', canonicalUrl);
    if (ogImage) {
      upsertMeta('property', 'og:image', ogImage);
    }

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', metaDesc);
    if (ogImage) {
      upsertMeta('name', 'twitter:image', ogImage);
    }

    upsertLink('canonical', canonicalUrl);
    upsertOrgJsonLd();
  }, [title, description, path]);
}
