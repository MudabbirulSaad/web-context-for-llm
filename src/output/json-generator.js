const fs = require('fs').promises;
const path = require('path');

class JsonGenerator {
    constructor(config, logger) {
        this.config = config;
        this.logger = logger;
    }

    /**
     * Generate JSON output files
     * @param {Object} processedData - Processed data with context
     * @param {string} outputDir - Output directory path
     */
    async generate(processedData, outputDir) {
        this.logger.info('Generating JSON output...');
        
        try {
            // Create timestamp for unique filenames
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const baseFilename = `scraped-data-${timestamp}`;
            
            // Generate main data file
            await this.generateMainFile(processedData, outputDir, baseFilename);
            
            // Generate individual page files
            await this.generatePageFiles(processedData, outputDir, timestamp);
            
            // Generate chunks file for LLM processing
            await this.generateChunksFile(processedData, outputDir, baseFilename);
            
            // Generate index file
            await this.generateIndexFile(processedData, outputDir, baseFilename);
            
            this.logger.success('JSON files generated successfully');
            
        } catch (error) {
            this.logger.error('Failed to generate JSON output', error);
            throw error;
        }
    }

    /**
     * Generate main data file with all content
     * @param {Object} processedData - Processed data
     * @param {string} outputDir - Output directory
     * @param {string} baseFilename - Base filename
     */
    async generateMainFile(processedData, outputDir, baseFilename) {
        const filename = path.join(outputDir, `${baseFilename}.json`);
        
        const output = {
            version: '1.0',
            generatedAt: new Date().toISOString(),
            metadata: processedData.metadata,
            summary: processedData.summary,
            siteStructure: processedData.siteStructure,
            hierarchy: processedData.hierarchy,
            linkGraph: processedData.linkGraph,
            pages: processedData.pages.map(page => ({
                url: page.url,
                title: page.title,
                metadata: page.metadata,
                text: page.text,
                content: page.content,
                links: page.links,
                images: page.images,
                extractedAt: page.extractedAt,
                wordCount: page.wordCount,
                characterCount: page.characterCount
            }))
        };
        
        await fs.writeFile(filename, JSON.stringify(output, null, 2), 'utf8');
        this.logger.debug(`Main JSON file created: ${filename}`);
    }

    /**
     * Generate individual page files
     * @param {Object} processedData - Processed data
     * @param {string} outputDir - Output directory
     * @param {string} timestamp - Timestamp for filenames
     */
    async generatePageFiles(processedData, outputDir, timestamp) {
        const pagesDir = path.join(outputDir, 'pages');
        await fs.mkdir(pagesDir, { recursive: true });
        
        for (let i = 0; i < processedData.pages.length; i++) {
            const page = processedData.pages[i];
            const filename = path.join(pagesDir, `page-${i + 1}-${timestamp}.json`);
            
            const pageOutput = {
                url: page.url,
                title: page.title,
                metadata: page.metadata,
                text: page.text,
                content: page.content,
                links: page.links,
                images: page.images,
                extractedAt: page.extractedAt,
                wordCount: page.wordCount,
                characterCount: page.characterCount,
                context: {
                    pageNumber: i + 1,
                    totalPages: processedData.pages.length,
                    section: this.getSection(page.url),
                    relatedPages: this.findRelatedPages(page, processedData.pages)
                }
            };
            
            await fs.writeFile(filename, JSON.stringify(pageOutput, null, 2), 'utf8');
        }
        
        this.logger.debug(`${processedData.pages.length} individual page files created`);
    }

    /**
     * Generate chunks file optimized for LLM processing
     * @param {Object} processedData - Processed data
     * @param {string} outputDir - Output directory
     * @param {string} baseFilename - Base filename
     */
    async generateChunksFile(processedData, outputDir, baseFilename) {
        const filename = path.join(outputDir, `${baseFilename}-chunks.json`);
        
        const output = {
            version: '1.0',
            generatedAt: new Date().toISOString(),
            metadata: {
                totalChunks: processedData.chunks.length,
                baseUrl: processedData.metadata.baseUrl,
                themes: processedData.metadata.themes,
                totalPages: processedData.metadata.totalPages
            },
            chunks: processedData.chunks.map(chunk => ({
                id: chunk.id,
                context: {
                    url: chunk.context.url,
                    title: chunk.context.title,
                    section: chunk.context.section,
                    chunkIndex: chunk.metadata.chunkIndex,
                    totalChunks: chunk.metadata.totalChunks
                },
                content: chunk.content,
                metadata: chunk.metadata
            }))
        };
        
        await fs.writeFile(filename, JSON.stringify(output, null, 2), 'utf8');
        this.logger.debug(`Chunks file created: ${filename}`);
    }

    /**
     * Generate index file with overview and navigation
     * @param {Object} processedData - Processed data
     * @param {string} outputDir - Output directory
     * @param {string} baseFilename - Base filename
     */
    async generateIndexFile(processedData, outputDir, baseFilename) {
        const filename = path.join(outputDir, 'index.json');
        
        const index = {
            generatedAt: new Date().toISOString(),
            mainFile: `${baseFilename}.json`,
            chunksFile: `${baseFilename}-chunks.json`,
            summary: processedData.summary,
            metadata: processedData.metadata,
            pages: processedData.pages.map((page, i) => ({
                pageNumber: i + 1,
                url: page.url,
                title: page.title,
                wordCount: page.wordCount,
                file: `pages/page-${i + 1}-${baseFilename.split('-').pop()}.json`
            })),
            structure: processedData.siteStructure,
            usage: {
                description: 'This is an index file for the scraped website data',
                files: {
                    main: 'Contains all scraped data in a single file',
                    chunks: 'Contains content split into LLM-friendly chunks with context',
                    pages: 'Individual page files in the pages/ directory',
                    markdown: 'Human-readable markdown files (if generated)'
                },
                llmUsage: {
                    recommendation: 'Use the chunks file for LLM processing to maintain context',
                    chunkSize: 'Each chunk is optimized for LLM context windows',
                    contextPreservation: 'Each chunk includes metadata about its position and related content'
                }
            }
        };
        
        await fs.writeFile(filename, JSON.stringify(index, null, 2), 'utf8');
        this.logger.debug(`Index file created: ${filename}`);
    }

    /**
     * Get section from URL
     * @param {string} url - Page URL
     * @returns {string} - Section name
     */
    getSection(url) {
        try {
            const urlObj = new URL(url);
            const pathParts = urlObj.pathname.split('/').filter(p => p);
            return pathParts[0] || 'root';
        } catch (error) {
            return 'unknown';
        }
    }

    /**
     * Find related pages based on links and structure
     * @param {Object} page - Current page
     * @param {Array} allPages - All scraped pages
     * @returns {Array} - Array of related page URLs
     */
    findRelatedPages(page, allPages) {
        const related = new Set();
        
        // Find pages that link to this page
        allPages.forEach(otherPage => {
            if (otherPage.url !== page.url) {
                const linksToThisPage = otherPage.links.some(link => 
                    link.href === page.url || page.url.includes(link.href)
                );
                
                if (linksToThisPage) {
                    related.add(otherPage.url);
                }
            }
        });
        
        // Find pages this page links to
        page.links.forEach(link => {
            const linkedPage = allPages.find(p => p.url === link.href || p.url.includes(link.href));
            if (linkedPage) {
                related.add(linkedPage.url);
            }
        });
        
        return Array.from(related).slice(0, 10); // Limit to 10 related pages
    }

    /**
     * Create a compact JSON representation for LLM context
     * @param {Object} processedData - Processed data
     * @returns {string} - Compact JSON string
     */
    createCompactJson(processedData) {
        const compact = {
            metadata: processedData.metadata,
            pages: processedData.pages.map(page => ({
                url: page.url,
                title: page.title,
                text: page.text.substring(0, 500) + '...', // Truncate for compactness
                wordCount: page.wordCount
            }))
        };
        
        return JSON.stringify(compact);
    }
}

module.exports = JsonGenerator;
