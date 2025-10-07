const fs = require('fs').promises;
const path = require('path');

class MarkdownGenerator {
    constructor(config, logger) {
        this.config = config;
        this.logger = logger;
    }

    /**
     * Generate Markdown output files
     * @param {Object} processedData - Processed data with context
     * @param {string} outputDir - Output directory path
     */
    async generate(processedData, outputDir) {
        this.logger.info('Generating Markdown output...');
        
        try {
            // Create timestamp for unique filenames
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const baseFilename = `scraped-data-${timestamp}`;
            
            // Generate main markdown file
            await this.generateMainFile(processedData, outputDir, baseFilename);
            
            // Generate individual page files
            await this.generatePageFiles(processedData, outputDir, timestamp);
            
            // Generate README
            await this.generateReadme(processedData, outputDir, baseFilename);
            
            this.logger.success('Markdown files generated successfully');
            
        } catch (error) {
            this.logger.error('Failed to generate Markdown output', error);
            throw error;
        }
    }

    /**
     * Generate main markdown file with all content
     * @param {Object} processedData - Processed data
     * @param {string} outputDir - Output directory
     * @param {string} baseFilename - Base filename
     */
    async generateMainFile(processedData, outputDir, baseFilename) {
        const filename = path.join(outputDir, `${baseFilename}.md`);
        
        let markdown = '';
        
        // Header
        markdown += `# Scraped Website Content\n\n`;
        markdown += `**Generated:** ${new Date().toISOString()}\n\n`;
        markdown += `**Base URL:** ${processedData.metadata.baseUrl}\n\n`;
        markdown += `---\n\n`;
        
        // Summary
        markdown += `## Summary\n\n`;
        markdown += `${processedData.summary.overview}\n\n`;
        markdown += `### Statistics\n\n`;
        markdown += `- **Total Pages:** ${processedData.summary.statistics.totalPages}\n`;
        markdown += `- **Total Words:** ${processedData.summary.statistics.totalWords.toLocaleString()}\n`;
        markdown += `- **Total Characters:** ${processedData.summary.statistics.totalCharacters.toLocaleString()}\n`;
        markdown += `- **Average Words per Page:** ${processedData.summary.statistics.averageWordsPerPage}\n\n`;
        
        if (processedData.summary.statistics.longestPage) {
            markdown += `- **Longest Page:** [${processedData.summary.statistics.longestPage.title}](${processedData.summary.statistics.longestPage.url}) (${processedData.summary.statistics.longestPage.wordCount} words)\n`;
        }
        
        if (processedData.summary.statistics.shortestPage) {
            markdown += `- **Shortest Page:** [${processedData.summary.statistics.shortestPage.title}](${processedData.summary.statistics.shortestPage.url}) (${processedData.summary.statistics.shortestPage.wordCount} words)\n`;
        }
        
        markdown += `\n`;
        
        // Themes
        if (processedData.metadata.themes && processedData.metadata.themes.length > 0) {
            markdown += `### Key Themes\n\n`;
            processedData.metadata.themes.slice(0, 10).forEach(theme => {
                markdown += `- **${theme.theme}** (${theme.count} occurrences)\n`;
            });
            markdown += `\n`;
        }
        
        // Key Pages
        if (processedData.summary.keyPages && processedData.summary.keyPages.length > 0) {
            markdown += `### Key Pages\n\n`;
            processedData.summary.keyPages.forEach((page, i) => {
                markdown += `${i + 1}. [${page.title}](${page.url}) - ${page.wordCount} words, ${page.linkCount} links\n`;
            });
            markdown += `\n`;
        }
        
        // Site Structure
        markdown += `## Site Structure\n\n`;
        markdown += `**Maximum Depth:** ${processedData.siteStructure.depth}\n\n`;
        markdown += `### Sections\n\n`;
        
        Object.entries(processedData.siteStructure.sections).forEach(([section, urls]) => {
            markdown += `- **${section}** (${urls.length} pages)\n`;
        });
        
        markdown += `\n---\n\n`;
        
        // Table of Contents
        markdown += `## Table of Contents\n\n`;
        processedData.pages.forEach((page, i) => {
            markdown += `${i + 1}. [${page.title}](#page-${i + 1}-${this.slugify(page.title)})\n`;
        });
        
        markdown += `\n---\n\n`;
        
        // Page Content
        markdown += `## Pages\n\n`;
        
        processedData.pages.forEach((page, i) => {
            markdown += this.generatePageMarkdown(page, i + 1);
            markdown += `\n---\n\n`;
        });
        
        await fs.writeFile(filename, markdown, 'utf8');
        this.logger.debug(`Main Markdown file created: ${filename}`);
    }

    /**
     * Generate individual page markdown files
     * @param {Object} processedData - Processed data
     * @param {string} outputDir - Output directory
     * @param {string} timestamp - Timestamp for filenames
     */
    async generatePageFiles(processedData, outputDir, timestamp) {
        const pagesDir = path.join(outputDir, 'pages-md');
        await fs.mkdir(pagesDir, { recursive: true });
        
        for (let i = 0; i < processedData.pages.length; i++) {
            const page = processedData.pages[i];
            const filename = path.join(pagesDir, `page-${i + 1}-${this.slugify(page.title)}.md`);
            
            const markdown = this.generatePageMarkdown(page, i + 1, true);
            
            await fs.writeFile(filename, markdown, 'utf8');
        }
        
        this.logger.debug(`${processedData.pages.length} individual Markdown page files created`);
    }

    /**
     * Generate markdown for a single page
     * @param {Object} page - Page data
     * @param {number} pageNumber - Page number
     * @param {boolean} standalone - Whether this is a standalone file
     * @returns {string} - Markdown content
     */
    generatePageMarkdown(page, pageNumber, standalone = false) {
        let markdown = '';
        
        // Header
        const headerLevel = standalone ? 1 : 2;
        const headerPrefix = '#'.repeat(headerLevel);
        
        markdown += `${headerPrefix} Page ${pageNumber}: ${page.title}\n\n`;
        
        if (!standalone) {
            markdown += `<a id="page-${pageNumber}-${this.slugify(page.title)}"></a>\n\n`;
        }
        
        // Metadata
        markdown += `**URL:** ${page.url}\n\n`;
        markdown += `**Extracted:** ${page.extractedAt}\n\n`;
        markdown += `**Word Count:** ${page.wordCount} | **Character Count:** ${page.characterCount}\n\n`;
        
        if (page.metadata.description) {
            markdown += `**Description:** ${page.metadata.description}\n\n`;
        }
        
        if (page.metadata.author) {
            markdown += `**Author:** ${page.metadata.author}\n\n`;
        }
        
        if (page.metadata.publishedDate) {
            markdown += `**Published:** ${new Date(page.metadata.publishedDate).toLocaleDateString()}\n\n`;
        }
        
        markdown += `---\n\n`;
        
        // Content with structure
        markdown += `### Content\n\n`;
        
        // Headings hierarchy
        if (page.content.headings.length > 0) {
            markdown += `#### Document Structure\n\n`;
            page.content.headings.forEach(heading => {
                const indent = '  '.repeat(heading.level - 1);
                markdown += `${indent}- ${heading.text}\n`;
            });
            markdown += `\n`;
        }
        
        // Main text content
        markdown += `#### Full Text\n\n`;
        markdown += `${page.text}\n\n`;
        
        // Lists
        if (page.content.lists.length > 0) {
            markdown += `#### Lists\n\n`;
            page.content.lists.forEach((list, i) => {
                markdown += `**List ${i + 1}** (${list.type}):\n\n`;
                list.items.forEach(item => {
                    const bullet = list.type === 'ol' ? '1.' : '-';
                    markdown += `${bullet} ${item}\n`;
                });
                markdown += `\n`;
            });
        }
        
        // Tables
        if (page.content.tables.length > 0) {
            markdown += `#### Tables\n\n`;
            page.content.tables.forEach((table, i) => {
                markdown += `**Table ${i + 1}:**\n\n`;
                
                if (table.rows.length > 0) {
                    // Header row
                    markdown += `| ${table.rows[0].join(' | ')} |\n`;
                    markdown += `| ${table.rows[0].map(() => '---').join(' | ')} |\n`;
                    
                    // Data rows
                    table.rows.slice(1).forEach(row => {
                        markdown += `| ${row.join(' | ')} |\n`;
                    });
                    markdown += `\n`;
                }
            });
        }
        
        // Links
        if (page.links.length > 0) {
            markdown += `#### Links (${page.links.length})\n\n`;
            const internalLinks = page.links.filter(l => !l.isExternal);
            const externalLinks = page.links.filter(l => l.isExternal);
            
            if (internalLinks.length > 0) {
                markdown += `**Internal Links (${internalLinks.length}):**\n\n`;
                internalLinks.slice(0, 20).forEach(link => {
                    markdown += `- [${link.text}](${link.href})\n`;
                });
                if (internalLinks.length > 20) {
                    markdown += `- ... and ${internalLinks.length - 20} more\n`;
                }
                markdown += `\n`;
            }
            
            if (externalLinks.length > 0) {
                markdown += `**External Links (${externalLinks.length}):**\n\n`;
                externalLinks.slice(0, 10).forEach(link => {
                    markdown += `- [${link.text}](${link.href})\n`;
                });
                if (externalLinks.length > 10) {
                    markdown += `- ... and ${externalLinks.length - 10} more\n`;
                }
                markdown += `\n`;
            }
        }
        
        // Images
        if (page.images.length > 0) {
            markdown += `#### Images (${page.images.length})\n\n`;
            page.images.slice(0, 10).forEach((image, i) => {
                markdown += `${i + 1}. ![${image.alt || 'Image'}](${image.src})\n`;
                if (image.title) {
                    markdown += `   - Title: ${image.title}\n`;
                }
            });
            if (page.images.length > 10) {
                markdown += `... and ${page.images.length - 10} more images\n`;
            }
            markdown += `\n`;
        }
        
        return markdown;
    }

    /**
     * Generate README file
     * @param {Object} processedData - Processed data
     * @param {string} outputDir - Output directory
     * @param {string} baseFilename - Base filename
     */
    async generateReadme(processedData, outputDir, baseFilename) {
        const filename = path.join(outputDir, 'README.md');
        
        let markdown = '';
        
        markdown += `# Web Scraping Results\n\n`;
        markdown += `This directory contains the scraped content from **${processedData.metadata.baseUrl}**\n\n`;
        markdown += `**Generated:** ${new Date().toISOString()}\n\n`;
        markdown += `---\n\n`;
        
        markdown += `## Files\n\n`;
        markdown += `### JSON Files\n\n`;
        markdown += `- \`${baseFilename}.json\` - Complete data in JSON format\n`;
        markdown += `- \`${baseFilename}-chunks.json\` - Content split into LLM-friendly chunks\n`;
        markdown += `- \`index.json\` - Index and navigation file\n`;
        markdown += `- \`pages/\` - Individual page JSON files\n\n`;
        
        markdown += `### Markdown Files\n\n`;
        markdown += `- \`${baseFilename}.md\` - Complete data in Markdown format\n`;
        markdown += `- \`pages-md/\` - Individual page Markdown files\n\n`;
        
        markdown += `---\n\n`;
        
        markdown += `## Summary\n\n`;
        markdown += `${processedData.summary.overview}\n\n`;
        
        markdown += `## Usage for LLM\n\n`;
        markdown += `For optimal LLM processing:\n\n`;
        markdown += `1. Use \`${baseFilename}-chunks.json\` for context-aware processing\n`;
        markdown += `2. Each chunk includes metadata about its position and context\n`;
        markdown += `3. Chunks are sized to fit within typical LLM context windows\n`;
        markdown += `4. The main JSON file contains complete structured data\n`;
        markdown += `5. Markdown files provide human-readable versions\n\n`;
        
        markdown += `## Statistics\n\n`;
        markdown += `- Pages: ${processedData.metadata.totalPages}\n`;
        markdown += `- Words: ${processedData.metadata.totalWords.toLocaleString()}\n`;
        markdown += `- Characters: ${processedData.metadata.totalCharacters.toLocaleString()}\n`;
        markdown += `- Chunks: ${processedData.chunks.length}\n\n`;
        
        await fs.writeFile(filename, markdown, 'utf8');
        this.logger.debug(`README file created: ${filename}`);
    }

    /**
     * Convert string to URL-friendly slug
     * @param {string} text - Text to slugify
     * @returns {string} - Slugified text
     */
    slugify(text) {
        return text
            .toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .substring(0, 50);
    }
}

module.exports = MarkdownGenerator;
