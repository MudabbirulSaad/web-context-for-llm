class ContextProcessor {
    constructor(config, logger) {
        this.config = config;
        this.logger = logger;
    }

    /**
     * Process scraped data to maintain context and relationships
     * @param {Array} scrapedData - Array of scraped page data
     * @returns {Object} - Processed data with context
     */
    async process(scrapedData) {
        this.logger.info('Processing content to preserve context...');
        
        try {
            // Build site structure
            const siteStructure = this.buildSiteStructure(scrapedData);
            
            // Create content hierarchy
            const hierarchy = this.createHierarchy(scrapedData);
            
            // Build link graph
            const linkGraph = this.buildLinkGraph(scrapedData);
            
            // Extract common themes and topics
            const themes = this.extractThemes(scrapedData);
            
            // Create context-aware chunks
            const chunks = this.createContextChunks(scrapedData);
            
            // Generate summary
            const summary = this.generateSummary(scrapedData);
            
            return {
                metadata: {
                    totalPages: scrapedData.length,
                    totalWords: this.calculateTotalWords(scrapedData),
                    totalCharacters: this.calculateTotalCharacters(scrapedData),
                    processedAt: new Date().toISOString(),
                    baseUrl: this.extractBaseUrl(scrapedData),
                    themes: themes
                },
                summary: summary,
                siteStructure: siteStructure,
                hierarchy: hierarchy,
                linkGraph: linkGraph,
                pages: scrapedData,
                chunks: chunks
            };
            
        } catch (error) {
            this.logger.error('Content processing failed', error);
            throw error;
        }
    }

    /**
     * Build site structure from scraped pages
     * @param {Array} scrapedData - Scraped page data
     * @returns {Object} - Site structure
     */
    buildSiteStructure(scrapedData) {
        const structure = {
            pages: [],
            sections: new Map(),
            depth: 0
        };
        
        scrapedData.forEach(page => {
            const urlPath = this.getUrlPath(page.url);
            const pathParts = urlPath.split('/').filter(p => p);
            
            structure.pages.push({
                url: page.url,
                title: page.title,
                path: urlPath,
                depth: pathParts.length,
                section: pathParts[0] || 'root'
            });
            
            // Group by section
            const section = pathParts[0] || 'root';
            if (!structure.sections.has(section)) {
                structure.sections.set(section, []);
            }
            structure.sections.get(section).push(page.url);
            
            // Track maximum depth
            structure.depth = Math.max(structure.depth, pathParts.length);
        });
        
        // Convert Map to object for JSON serialization
        structure.sections = Object.fromEntries(structure.sections);
        
        return structure;
    }

    /**
     * Create content hierarchy based on headings
     * @param {Array} scrapedData - Scraped page data
     * @returns {Array} - Hierarchical content structure
     */
    createHierarchy(scrapedData) {
        const hierarchy = [];
        
        scrapedData.forEach(page => {
            const pageHierarchy = {
                url: page.url,
                title: page.title,
                sections: []
            };
            
            let currentSection = null;
            let currentSubsection = null;
            
            // Build hierarchy from headings
            page.content.headings.forEach(heading => {
                if (heading.level === 1 || heading.level === 2) {
                    // Main section
                    currentSection = {
                        title: heading.text,
                        level: heading.level,
                        subsections: [],
                        content: []
                    };
                    pageHierarchy.sections.push(currentSection);
                    currentSubsection = null;
                } else if (heading.level === 3 || heading.level === 4) {
                    // Subsection
                    if (currentSection) {
                        currentSubsection = {
                            title: heading.text,
                            level: heading.level,
                            content: []
                        };
                        currentSection.subsections.push(currentSubsection);
                    }
                } else {
                    // Lower level heading - add to current subsection or section
                    const item = {
                        title: heading.text,
                        level: heading.level
                    };
                    
                    if (currentSubsection) {
                        currentSubsection.content.push(item);
                    } else if (currentSection) {
                        currentSection.content.push(item);
                    }
                }
            });
            
            hierarchy.push(pageHierarchy);
        });
        
        return hierarchy;
    }

    /**
     * Build link graph showing relationships between pages
     * @param {Array} scrapedData - Scraped page data
     * @returns {Object} - Link graph
     */
    buildLinkGraph(scrapedData) {
        const graph = {
            nodes: [],
            edges: []
        };
        
        // Create nodes
        scrapedData.forEach(page => {
            graph.nodes.push({
                id: page.url,
                title: page.title,
                wordCount: page.wordCount
            });
        });
        
        // Create edges (links between pages)
        scrapedData.forEach(sourcePage => {
            sourcePage.links.forEach(link => {
                // Check if link points to another scraped page
                const targetPage = scrapedData.find(p => p.url === link.href || p.url.includes(link.href));
                
                if (targetPage) {
                    graph.edges.push({
                        source: sourcePage.url,
                        target: targetPage.url,
                        text: link.text
                    });
                }
            });
        });
        
        return graph;
    }

    /**
     * Extract common themes and topics from content
     * @param {Array} scrapedData - Scraped page data
     * @returns {Array} - Array of themes
     */
    extractThemes(scrapedData) {
        const themes = new Map();
        
        scrapedData.forEach(page => {
            // Extract from headings
            page.content.headings.forEach(heading => {
                const words = this.extractKeywords(heading.text);
                words.forEach(word => {
                    themes.set(word, (themes.get(word) || 0) + 1);
                });
            });
            
            // Extract from metadata keywords
            if (page.metadata.keywords) {
                const keywords = page.metadata.keywords.split(',').map(k => k.trim().toLowerCase());
                keywords.forEach(keyword => {
                    if (keyword) {
                        themes.set(keyword, (themes.get(keyword) || 0) + 2); // Weight keywords higher
                    }
                });
            }
        });
        
        // Sort by frequency and return top themes
        return Array.from(themes.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 20)
            .map(([theme, count]) => ({ theme, count }));
    }

    /**
     * Create context-aware chunks for LLM processing
     * @param {Array} scrapedData - Scraped page data
     * @returns {Array} - Array of content chunks with context
     */
    createContextChunks(scrapedData) {
        const chunks = [];
        const maxChunkSize = 2000; // characters per chunk
        
        scrapedData.forEach(page => {
            const pageContext = {
                url: page.url,
                title: page.title,
                section: this.getUrlPath(page.url).split('/')[1] || 'root'
            };
            
            // Split content into chunks while preserving context
            const text = page.text;
            
            if (text.length <= maxChunkSize) {
                // Single chunk
                chunks.push({
                    id: `${page.url}_0`,
                    context: pageContext,
                    content: text,
                    metadata: {
                        chunkIndex: 0,
                        totalChunks: 1,
                        wordCount: page.wordCount
                    }
                });
            } else {
                // Multiple chunks
                const paragraphs = page.content.paragraphs;
                let currentChunk = '';
                let chunkIndex = 0;
                
                paragraphs.forEach((paragraph, idx) => {
                    if (currentChunk.length + paragraph.text.length > maxChunkSize && currentChunk.length > 0) {
                        // Save current chunk
                        chunks.push({
                            id: `${page.url}_${chunkIndex}`,
                            context: pageContext,
                            content: currentChunk.trim(),
                            metadata: {
                                chunkIndex: chunkIndex,
                                totalChunks: -1, // Will be updated later
                                paragraphRange: [idx - 1, idx]
                            }
                        });
                        
                        currentChunk = '';
                        chunkIndex++;
                    }
                    
                    currentChunk += paragraph.text + '\n\n';
                });
                
                // Save last chunk
                if (currentChunk.trim()) {
                    chunks.push({
                        id: `${page.url}_${chunkIndex}`,
                        context: pageContext,
                        content: currentChunk.trim(),
                        metadata: {
                            chunkIndex: chunkIndex,
                            totalChunks: chunkIndex + 1
                        }
                    });
                }
                
                // Update totalChunks for all chunks from this page
                const totalChunks = chunkIndex + 1;
                chunks.forEach(chunk => {
                    if (chunk.id.startsWith(page.url)) {
                        chunk.metadata.totalChunks = totalChunks;
                    }
                });
            }
        });
        
        return chunks;
    }

    /**
     * Generate summary of scraped content
     * @param {Array} scrapedData - Scraped page data
     * @returns {Object} - Summary information
     */
    generateSummary(scrapedData) {
        const summary = {
            overview: '',
            keyPages: [],
            statistics: {
                totalPages: scrapedData.length,
                totalWords: this.calculateTotalWords(scrapedData),
                totalCharacters: this.calculateTotalCharacters(scrapedData),
                averageWordsPerPage: 0,
                longestPage: null,
                shortestPage: null
            }
        };
        
        // Calculate statistics
        if (scrapedData.length > 0) {
            summary.statistics.averageWordsPerPage = Math.round(
                summary.statistics.totalWords / scrapedData.length
            );
            
            // Find longest and shortest pages
            const sortedByLength = [...scrapedData].sort((a, b) => b.wordCount - a.wordCount);
            summary.statistics.longestPage = {
                url: sortedByLength[0].url,
                title: sortedByLength[0].title,
                wordCount: sortedByLength[0].wordCount
            };
            summary.statistics.shortestPage = {
                url: sortedByLength[sortedByLength.length - 1].url,
                title: sortedByLength[sortedByLength.length - 1].title,
                wordCount: sortedByLength[sortedByLength.length - 1].wordCount
            };
            
            // Identify key pages (pages with most links or highest word count)
            summary.keyPages = sortedByLength.slice(0, 5).map(page => ({
                url: page.url,
                title: page.title,
                wordCount: page.wordCount,
                linkCount: page.links.length
            }));
        }
        
        // Generate overview
        const baseUrl = this.extractBaseUrl(scrapedData);
        summary.overview = `Scraped ${scrapedData.length} pages from ${baseUrl}. ` +
            `Total content: ${summary.statistics.totalWords} words across ${summary.statistics.totalCharacters} characters.`;
        
        return summary;
    }

    /**
     * Extract keywords from text
     * @param {string} text - Text to extract keywords from
     * @returns {Array} - Array of keywords
     */
    extractKeywords(text) {
        // Simple keyword extraction - remove common words
        const commonWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could', 'may', 'might', 'can']);
        
        return text.toLowerCase()
            .split(/\W+/)
            .filter(word => word.length > 3 && !commonWords.has(word));
    }

    /**
     * Get URL path without domain
     * @param {string} url - Full URL
     * @returns {string} - URL path
     */
    getUrlPath(url) {
        try {
            return new URL(url).pathname;
        } catch (error) {
            return '';
        }
    }

    /**
     * Extract base URL from scraped data
     * @param {Array} scrapedData - Scraped page data
     * @returns {string} - Base URL
     */
    extractBaseUrl(scrapedData) {
        if (scrapedData.length === 0) return '';
        
        try {
            const url = new URL(scrapedData[0].url);
            return `${url.protocol}//${url.hostname}`;
        } catch (error) {
            return '';
        }
    }

    /**
     * Calculate total words across all pages
     * @param {Array} scrapedData - Scraped page data
     * @returns {number} - Total word count
     */
    calculateTotalWords(scrapedData) {
        return scrapedData.reduce((sum, page) => sum + (page.wordCount || 0), 0);
    }

    /**
     * Calculate total characters across all pages
     * @param {Array} scrapedData - Scraped page data
     * @returns {number} - Total character count
     */
    calculateTotalCharacters(scrapedData) {
        return scrapedData.reduce((sum, page) => sum + (page.characterCount || 0), 0);
    }
}

module.exports = ContextProcessor;
