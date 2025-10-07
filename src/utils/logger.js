class Logger {
    constructor(options = {}) {
        this.verbose = options.verbose || false;
        this.silent = options.silent || false;
        this.logLevel = options.logLevel || 'info';
        
        this.levels = {
            error: 0,
            warn: 1,
            info: 2,
            debug: 3
        };
    }

    /**
     * Log an error message
     * @param {string} message - Error message
     * @param {Error} error - Optional error object
     */
    error(message, error = null) {
        if (this.silent || this.levels[this.logLevel] < this.levels.error) return;
        
        console.error(`[ERROR] ${message}`);
        if (error && this.verbose) {
            console.error(error.stack || error.message);
        }
    }

    /**
     * Log a warning message
     * @param {string} message - Warning message
     */
    warn(message) {
        if (this.silent || this.levels[this.logLevel] < this.levels.warn) return;
        
        console.warn(`[WARN] ${message}`);
    }

    /**
     * Log an info message
     * @param {string} message - Info message
     */
    info(message) {
        if (this.silent || this.levels[this.logLevel] < this.levels.info) return;
        
        console.log(`[INFO] ${message}`);
    }

    /**
     * Log a debug message (only in verbose mode)
     * @param {string} message - Debug message
     */
    debug(message) {
        if (this.silent || !this.verbose || this.levels[this.logLevel] < this.levels.debug) return;
        
        console.log(`[DEBUG] ${message}`);
    }

    /**
     * Log a success message
     * @param {string} message - Success message
     */
    success(message) {
        if (this.silent) return;
        
        console.log(`[SUCCESS] ${message}`);
    }

    /**
     * Log progress information
     * @param {string} message - Progress message
     * @param {number} current - Current progress
     * @param {number} total - Total items
     */
    progress(message, current = null, total = null) {
        if (this.silent) return;
        
        let progressText = message;
        if (current !== null && total !== null) {
            const percentage = Math.round((current / total) * 100);
            progressText += ` (${current}/${total} - ${percentage}%)`;
        }
        
        // Use \r to overwrite the same line for progress updates
        process.stdout.write(`\r[PROGRESS] ${progressText}`);
        
        // If this is the final progress update, add a newline
        if (current === total) {
            console.log('');
        }
    }

    /**
     * Clear the current progress line
     */
    clearProgress() {
        if (this.silent) return;
        process.stdout.write('\r\x1b[K'); // Clear current line
    }

    /**
     * Log a separator line
     */
    separator() {
        if (this.silent) return;
        console.log('─'.repeat(50));
    }

    /**
     * Log structured data in a readable format
     * @param {string} title - Title for the data
     * @param {Object} data - Data to log
     */
    data(title, data) {
        if (this.silent) return;
        
        console.log(`[DATA] ${title}:`);
        if (typeof data === 'object') {
            console.log(JSON.stringify(data, null, 2));
        } else {
            console.log(data);
        }
    }

    /**
     * Create a timer for measuring execution time
     * @param {string} label - Timer label
     * @returns {Function} - Function to call to end the timer
     */
    timer(label) {
        const start = Date.now();
        
        return () => {
            const duration = Date.now() - start;
            this.info(`${label} completed in ${duration}ms`);
            return duration;
        };
    }

    /**
     * Set verbose mode
     * @param {boolean} verbose - Enable verbose logging
     */
    setVerbose(verbose) {
        this.verbose = verbose;
    }

    /**
     * Set silent mode
     * @param {boolean} silent - Enable silent mode
     */
    setSilent(silent) {
        this.silent = silent;
    }

    /**
     * Set log level
     * @param {string} level - Log level (error, warn, info, debug)
     */
    setLogLevel(level) {
        if (this.levels.hasOwnProperty(level)) {
            this.logLevel = level;
        }
    }
}

module.exports = Logger;
