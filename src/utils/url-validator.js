const { URL } = require('url');

class URLValidator {
    constructor() {
        this.allowedProtocols = ['http:', 'https:'];
        this.blockedDomains = [
            'localhost',
            '127.0.0.1',
            '0.0.0.0'
        ];
    }

    /**
     * Validates if a URL is properly formatted and accessible
     * @param {string} urlString - The URL to validate
     * @returns {Object} - Validation result with isValid boolean and error message
     */
    validate(urlString) {
        try {
            const url = new URL(urlString);
            
            // Check protocol
            if (!this.allowedProtocols.includes(url.protocol)) {
                return {
                    isValid: false,
                    error: `Protocol ${url.protocol} is not allowed. Use http: or https:`
                };
            }

            // Check for blocked domains (optional security measure)
            if (this.blockedDomains.includes(url.hostname)) {
                return {
                    isValid: false,
                    error: `Domain ${url.hostname} is blocked`
                };
            }

            // Check for valid hostname
            if (!url.hostname || url.hostname.length === 0) {
                return {
                    isValid: false,
                    error: 'Invalid hostname'
                };
            }

            return {
                isValid: true,
                url: url,
                normalizedUrl: this.normalizeUrl(url)
            };

        } catch (error) {
            return {
                isValid: false,
                error: `Invalid URL format: ${error.message}`
            };
        }
    }

    /**
     * Normalizes a URL by removing fragments and sorting query parameters
     * @param {URL} url - URL object to normalize
     * @returns {string} - Normalized URL string
     */
    normalizeUrl(url) {
        const normalized = new URL(url.href);
        
        // Remove fragment
        normalized.hash = '';
        
        // Sort query parameters for consistency
        const params = new URLSearchParams(normalized.search);
        const sortedParams = new URLSearchParams();
        
        [...params.keys()].sort().forEach(key => {
            params.getAll(key).forEach(value => {
                sortedParams.append(key, value);
            });
        });
        
        normalized.search = sortedParams.toString();
        
        // Ensure trailing slash consistency
        if (normalized.pathname === '' || normalized.pathname === '/') {
            normalized.pathname = '/';
        }
        
        return normalized.href;
    }

    /**
     * Checks if a URL is internal to a given domain
     * @param {string} url - URL to check
     * @param {string} baseDomain - Base domain to compare against
     * @returns {boolean} - True if URL is internal
     */
    isInternalUrl(url, baseDomain) {
        try {
            const urlObj = new URL(url);
            const baseObj = new URL(baseDomain);
            
            return urlObj.hostname === baseObj.hostname;
        } catch (error) {
            return false;
        }
    }

    /**
     * Resolves a relative URL against a base URL
     * @param {string} relativeUrl - Relative URL
     * @param {string} baseUrl - Base URL
     * @returns {string|null} - Resolved absolute URL or null if invalid
     */
    resolveUrl(relativeUrl, baseUrl) {
        try {
            return new URL(relativeUrl, baseUrl).href;
        } catch (error) {
            return null;
        }
    }

    /**
     * Extracts domain from URL
     * @param {string} url - URL to extract domain from
     * @returns {string|null} - Domain or null if invalid
     */
    extractDomain(url) {
        try {
            return new URL(url).hostname;
        } catch (error) {
            return null;
        }
    }

    /**
     * Checks if URL points to a file that should be skipped
     * @param {string} url - URL to check
     * @returns {boolean} - True if URL should be skipped
     */
    shouldSkipUrl(url) {
        const skipExtensions = [
            '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
            '.zip', '.rar', '.tar', '.gz', '.7z',
            '.mp3', '.mp4', '.avi', '.mov', '.wmv',
            '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg',
            '.css', '.js', '.xml', '.rss'
        ];

        try {
            const urlObj = new URL(url);
            const pathname = urlObj.pathname.toLowerCase();
            
            return skipExtensions.some(ext => pathname.endsWith(ext));
        } catch (error) {
            return true; // Skip invalid URLs
        }
    }
}

module.exports = URLValidator;
