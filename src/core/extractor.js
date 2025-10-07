const cheerio = require('cheerio');

class ContentExtractor {
    constructor(config, logger) {
        this.config = config;
        this.logger = logger;
        
        // Selectors for content extraction
        this.contentSelectors = [
            'main',
            'article',
            '.content',
            '.main-content',
            '#content',
            '#main',
            '.post-content',
            '.entry-content',
            '.article-content'
        ];
        
        // Elements to remove (noise)
        this.noiseSelectors = [
            'script',
            'style',
            'nav',
            'header',
            'footer',
            '.navigation',
            '.sidebar',
            '.ads',
            '.advertisement',
            '.social-share',
            '.comments',
            '.related-posts',
            '.breadcrumb',
            'noscript'
        ];
    }

    /**
     * Extract meaningful content from HTML
     * @param {Object} pageData - Page data with html, title, url
     * @returns {Object} - Extracted content with metadata
     */
    async extract(pageData) {
        try {
            const $ = cheerio.load(pageData.html);
            
            // Remove noise elements
            this.removeNoise($);
            
            // Extract main content
            const mainContent = this.extractMainContent($);
            
            // Extract metadata
            const metadata = this.extractMetadata($, pageData);
            
            // Extract structured content
            const structuredContent = this.extractStructuredContent($);
            
            // Extract links
            const links = this.extractLinks($, pageData.url);
            
            // Extract images if enabled
            const images = this.config.get('includeImages') ? this.extractImages($, pageData.url) : [];
            
            // Combine all text content
            const allText = this.combineTextContent(structuredContent);
            
            return {
                url: pageData.url,
                title: pageData.title || metadata.title || 'Untitled',
                metadata: metadata,
                text: allText,
                content: structuredContent,
                links: links,
                images: images,
                extractedAt: new Date().toISOString(),
                wordCount: this.countWords(allText),
                characterCount: allText.length
            };
            
        } catch (error) {
            this.logger.error(`Content extraction failed for ${pageData.url}`, error);
            throw error;
        }
    }

    /**
     * Remove noise elements from the DOM
     * @param {CheerioAPI} $ - Cheerio instance
     */
    removeNoise($) {
        this.noiseSelectors.forEach(selector => {
            $(selector).remove();
        });
        
        // Remove elements with common noise classes/ids
        $('[class*="ad-"], [id*="ad-"], [class*="advertisement"], [class*="social"], [class*="share"]').remove();
        
        // Remove empty elements
        $('p:empty, div:empty, span:empty').remove();
    }

    /**
     * Extract main content from the page
     * @param {CheerioAPI} $ - Cheerio instance
     * @returns {CheerioStatic} - Main content element
     */
    extractMainContent($) {
        // Try to find main content using common selectors
        for (const selector of this.contentSelectors) {
            const element = $(selector);
            if (element.length > 0 && element.text().trim().length > 100) {
                return element.first();
            }
        }
        
        // Fallback to body if no main content found
        return $('body');
    }

    /**
     * Extract metadata from the page
     * @param {CheerioAPI} $ - Cheerio instance
     * @param {Object} pageData - Original page data
     * @returns {Object} - Extracted metadata
     */
    extractMetadata($, pageData) {
        const metadata = {
            title: $('title').text().trim(),
            description: $('meta[name="description"]').attr('content') || '',
            keywords: $('meta[name="keywords"]').attr('content') || '',
            author: $('meta[name="author"]').attr('content') || '',
            publishedDate: this.extractPublishedDate($),
            language: $('html').attr('lang') || 'en',
            canonical: $('link[rel="canonical"]').attr('href') || pageData.url,
            
            // Open Graph metadata
            ogTitle: $('meta[property="og:title"]').attr('content') || '',
            ogDescription: $('meta[property="og:description"]').attr('content') || '',
            ogImage: $('meta[property="og:image"]').attr('content') || '',
            ogType: $('meta[property="og:type"]').attr('content') || '',
            
            // Twitter Card metadata
            twitterTitle: $('meta[name="twitter:title"]').attr('content') || '',
            twitterDescription: $('meta[name="twitter:description"]').attr('content') || '',
            twitterImage: $('meta[name="twitter:image"]').attr('content') || '',
            
            // Schema.org structured data
            structuredData: this.extractStructuredData($)
        };
        
        return metadata;
    }

    /**
     * Extract structured content maintaining hierarchy
     * @param {CheerioAPI} $ - Cheerio instance
     * @returns {Object} - Structured content
     */
    extractStructuredContent($) {
        const content = {
            headings: [],
            paragraphs: [],
            lists: [],
            tables: [],
            sections: []
        };
        
        // Extract headings with hierarchy
        $('h1, h2, h3, h4, h5, h6').each((i, el) => {
            const $el = $(el);
            const level = parseInt(el.tagName.substring(1));
            const text = $el.text().trim();
            
            if (text) {
                content.headings.push({
                    level: level,
                    text: text,
                    id: $el.attr('id') || null,
                    position: i
                });
            }
        });
        
        // Extract paragraphs
        $('p').each((i, el) => {
            const text = $(el).text().trim();
            if (text && text.length >= this.config.get('minTextLength')) {
                content.paragraphs.push({
                    text: text,
                    position: i
                });
            }
        });
        
        // Extract lists
        $('ul, ol').each((i, el) => {
            const $el = $(el);
            const items = [];
            
            $el.find('li').each((j, li) => {
                const text = $(li).text().trim();
                if (text) {
                    items.push(text);
                }
            });
            
            if (items.length > 0) {
                content.lists.push({
                    type: el.tagName.toLowerCase(),
                    items: items,
                    position: i
                });
            }
        });
        
        // Extract tables
        $('table').each((i, el) => {
            const $table = $(el);
            const rows = [];
            
            $table.find('tr').each((j, tr) => {
                const cells = [];
                $(tr).find('td, th').each((k, cell) => {
                    cells.push($(cell).text().trim());
                });
                if (cells.length > 0) {
                    rows.push(cells);
                }
            });
            
            if (rows.length > 0) {
                content.tables.push({
                    rows: rows,
                    position: i
                });
            }
        });
        
        return content;
    }

    /**
     * Extract links from the page
     * @param {CheerioAPI} $ - Cheerio instance
     * @param {string} baseUrl - Base URL for resolving relative links
     * @returns {Array} - Array of link objects
     */
    extractLinks($, baseUrl) {
        const links = [];
        
        $('a[href]').each((i, el) => {
            const $el = $(el);
            const href = $el.attr('href');
            const text = $el.text().trim();
            const title = $el.attr('title') || '';
            
            if (href && text) {
                links.push({
                    href: href,
                    text: text,
                    title: title,
                    isExternal: this.isExternalLink(href, baseUrl)
                });
            }
        });
        
        return links;
    }

    /**
     * Extract images from the page
     * @param {CheerioAPI} $ - Cheerio instance
     * @param {string} baseUrl - Base URL for resolving relative URLs
     * @returns {Array} - Array of image objects
     */
    extractImages($, baseUrl) {
        const images = [];
        
        $('img[src]').each((i, el) => {
            const $el = $(el);
            const src = $el.attr('src');
            const alt = $el.attr('alt') || '';
            const title = $el.attr('title') || '';
            
            if (src) {
                images.push({
                    src: src,
                    alt: alt,
                    title: title,
                    width: $el.attr('width') || null,
                    height: $el.attr('height') || null
                });
            }
        });
        
        return images;
    }

    /**
     * Extract published date from various sources
     * @param {CheerioAPI} $ - Cheerio instance
     * @returns {string|null} - Published date or null
     */
    extractPublishedDate($) {
        // Try various meta tags and selectors
        const dateSelectors = [
            'meta[property="article:published_time"]',
            'meta[name="date"]',
            'meta[name="publish-date"]',
            'meta[name="publication-date"]',
            'time[datetime]',
            '.published',
            '.date',
            '.post-date'
        ];
        
        for (const selector of dateSelectors) {
            const element = $(selector);
            if (element.length > 0) {
                const dateValue = element.attr('content') || element.attr('datetime') || element.text();
                if (dateValue) {
                    const date = new Date(dateValue);
                    if (!isNaN(date.getTime())) {
                        return date.toISOString();
                    }
                }
            }
        }
        
        return null;
    }

    /**
     * Extract structured data (JSON-LD, microdata)
     * @param {CheerioAPI} $ - Cheerio instance
     * @returns {Array} - Array of structured data objects
     */
    extractStructuredData($) {
        const structuredData = [];
        
        // Extract JSON-LD
        $('script[type="application/ld+json"]').each((i, el) => {
            try {
                const data = JSON.parse($(el).html());
                structuredData.push(data);
            } catch (error) {
                // Ignore invalid JSON-LD
            }
        });
        
        return structuredData;
    }

    /**
     * Combine all text content into a single string
     * @param {Object} structuredContent - Structured content object
     * @returns {string} - Combined text content
     */
    combineTextContent(structuredContent) {
        let text = '';
        
        // Add headings
        structuredContent.headings.forEach(heading => {
            text += `${'#'.repeat(heading.level)} ${heading.text}\n\n`;
        });
        
        // Add paragraphs
        structuredContent.paragraphs.forEach(paragraph => {
            text += `${paragraph.text}\n\n`;
        });
        
        // Add lists
        structuredContent.lists.forEach(list => {
            list.items.forEach(item => {
                const bullet = list.type === 'ol' ? '1.' : '-';
                text += `${bullet} ${item}\n`;
            });
            text += '\n';
        });
        
        return text.trim();
    }

    /**
     * Check if a link is external
     * @param {string} href - Link href
     * @param {string} baseUrl - Base URL
     * @returns {boolean} - True if external
     */
    isExternalLink(href, baseUrl) {
        try {
            const url = new URL(href, baseUrl);
            const base = new URL(baseUrl);
            return url.hostname !== base.hostname;
        } catch (error) {
            return false;
        }
    }

    /**
     * Count words in text
     * @param {string} text - Text to count
     * @returns {number} - Word count
     */
    countWords(text) {
        return text.trim().split(/\s+/).filter(word => word.length > 0).length;
    }
}

module.exports = ContentExtractor;
