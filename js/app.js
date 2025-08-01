class YouTubeSearchApp {
    constructor() {
        this.youtubeAPI = new YouTubeAPI();
        this.excelExporter = new ExcelExporter();
        this.currentResults = [];
        this.currentPage = 1;
        this.resultsPerPage = 20;
        this.currentFilters = {};
        this.currentQuery = '';
        
        this.initializeElements();
        this.bindEventListeners();
        this.loadSavedApiKey();
    }

    initializeElements() {
        this.elements = {
            searchInput: document.getElementById('searchInput'),
            searchModeText: document.getElementById('searchModeText'),
            searchBtnText: document.getElementById('searchBtnText'),
            categoryFilter: document.getElementById('categoryFilter'),
            searchBtn: document.getElementById('searchBtn'),
            timeFilter: document.getElementById('timeFilter'),
            viewsFilter: document.getElementById('viewsFilter'),
            durationFilter: document.getElementById('durationFilter'),
            apiKey: document.getElementById('apiKey'),
            saveApiKey: document.getElementById('saveApiKey'),
            resultsHeader: document.querySelector('.results-header'),
            resultsCount: document.getElementById('resultsCount'),
            exportBtn: document.getElementById('exportBtn'),
            loadingSpinner: document.getElementById('loadingSpinner'),
            errorMessage: document.getElementById('errorMessage'),
            resultsContainer: document.getElementById('resultsContainer'),
            pagination: document.querySelector('.pagination'),
            prevPage: document.getElementById('prevPage'),
            nextPage: document.getElementById('nextPage'),
            pageInfo: document.getElementById('pageInfo')
        };
    }

    bindEventListeners() {
        this.elements.searchBtn.addEventListener('click', () => this.performSearch());
        
        // 關鍵字輸入框監聽
        this.elements.searchInput.addEventListener('input', () => this.updateSearchMode());
        this.elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.performSearch();
        });
        
        this.elements.saveApiKey.addEventListener('click', () => this.saveApiKey());
        this.elements.apiKey.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.saveApiKey();
        });
        
        this.elements.exportBtn.addEventListener('click', () => this.exportResults());
        
        this.elements.prevPage.addEventListener('click', () => this.changePage(-1));
        this.elements.nextPage.addEventListener('click', () => this.changePage(1));
        
        [this.elements.categoryFilter, this.elements.timeFilter, this.elements.viewsFilter, this.elements.durationFilter].forEach(filter => {
            filter.addEventListener('change', () => {
                this.updateSearchMode();
                if (this.currentResults.length > 0) {
                    this.performSearch();
                }
            });
        });

        // 初始化搜尋模式顯示
        this.updateSearchMode();
    }

    loadSavedApiKey() {
        const savedKey = this.youtubeAPI.getApiKey();
        if (savedKey) {
            this.elements.apiKey.value = savedKey;
        }
    }

    saveApiKey() {
        const apiKey = this.elements.apiKey.value.trim();
        if (!apiKey) {
            this.showError('請輸入 API 金鑰');
            return;
        }
        
        this.youtubeAPI.setApiKey(apiKey);
        this.showSuccess('API 金鑰已儲存');
    }

    updateSearchMode() {
        try {
            const query = this.elements.searchInput.value.trim();
            const hasTimeFilter = this.elements.timeFilter.value;
            const hasKeyword = query.length > 0;
            
            let modeText = '';
            let btnText = '';
            
            if (!hasKeyword && !hasTimeFilter) {
                modeText = '探索模式';
                btnText = '探索熱門影片';
            } else if (hasKeyword && (hasTimeFilter || 
                       this.elements.categoryFilter.value || 
                       this.elements.viewsFilter.value !== '0' || 
                       this.elements.durationFilter.value)) {
                modeText = '混合搜尋';
                btnText = '關鍵字 + 篩選搜尋';
            } else if (hasKeyword) {
                modeText = '關鍵字搜尋';
                btnText = '關鍵字搜尋';
            } else {
                modeText = '篩選模式';
                btnText = '條件篩選';
            }
            
            if (this.elements.searchModeText) {
                this.elements.searchModeText.textContent = modeText;
            }
            
            // 確保按鈕內容正確設定
            if (this.elements.searchBtn) {
                this.elements.searchBtn.innerHTML = `<i class="fas fa-search"></i> <span id="searchBtnText">${btnText}</span>`;
                
                // 重新獲取按鈕文字元素的引用
                this.elements.searchBtnText = document.getElementById('searchBtnText');
            }
        } catch (error) {
            console.error('Error in updateSearchMode:', error);
        }
    }

    async performSearch() {
        if (!this.youtubeAPI.getApiKey()) {
            this.showError('請先設定 YouTube API 金鑰');
            return;
        }

        const query = this.elements.searchInput.value.trim();
        this.currentQuery = query;
        this.currentFilters = {
            categoryFilter: this.elements.categoryFilter.value,
            timeFilter: this.elements.timeFilter.value,
            viewsFilter: this.elements.viewsFilter.value,
            durationFilter: this.elements.durationFilter.value
        };

        this.showLoading(true);
        this.hideError();
        this.hideResults();

        try {
            const results = await this.youtubeAPI.searchVideos(query, this.currentFilters);
            this.currentResults = results.items;
            this.currentSearchMode = results.searchMode;
            this.currentPage = 1;
            
            if (this.currentResults.length === 0) {
                const modeInfo = this.getSearchModeInfo();
                this.showError(`在 ${modeInfo} 下沒有找到符合條件的影片`);
                this.showLoading(false);
                return;
            }

            this.displayResults();
            this.updateResultsInfo();
            this.showResults();
            
        } catch (error) {
            console.error('Search failed:', error);
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }

    getSearchModeInfo() {
        switch (this.currentSearchMode) {
            case 'popular':
                return '探索模式';
            case 'search':
                return this.currentQuery ? '關鍵字搜尋模式' : '篩選模式';
            default:
                return '搜尋模式';
        }
    }

    displayResults() {
        const startIndex = (this.currentPage - 1) * this.resultsPerPage;
        const endIndex = Math.min(startIndex + this.resultsPerPage, this.currentResults.length);
        const pageResults = this.currentResults.slice(startIndex, endIndex);

        this.elements.resultsContainer.innerHTML = '';

        pageResults.forEach(video => {
            const videoCard = this.createVideoCard(video);
            this.elements.resultsContainer.appendChild(videoCard);
        });

        this.updatePagination();
    }

    createVideoCard(video) {
        const card = document.createElement('div');
        card.className = 'video-card';

        const thumbnail = video.thumbnails.medium || video.thumbnails.default;
        const formattedViews = this.youtubeAPI.formatViewCount(video.viewCount);
        const formattedDate = this.youtubeAPI.formatPublishedDate(video.publishedAt);
        const formattedDuration = this.youtubeAPI.formatDuration(video.duration);

        card.innerHTML = `
            <div class="video-thumbnail">
                <img src="${thumbnail.url}" alt="${this.escapeHtml(video.title)}" loading="lazy">
                ${formattedDuration ? `<div class="video-duration">${formattedDuration}</div>` : ''}
            </div>
            <div class="video-info">
                <div class="video-title">
                    <a href="${video.url}" target="_blank" rel="noopener noreferrer">
                        ${this.escapeHtml(video.title)}
                    </a>
                </div>
                <div class="video-channel">${this.escapeHtml(video.channelTitle)}</div>
                <div class="video-meta">
                    <div class="video-views">
                        <i class="fas fa-eye"></i>
                        <span>${formattedViews} 次觀看</span>
                    </div>
                    <div class="video-date">
                        <i class="fas fa-clock"></i>
                        <span>${formattedDate}</span>
                    </div>
                </div>
            </div>
        `;

        return card;
    }

    updateResultsInfo() {
        const totalResults = this.currentResults.length;
        this.elements.resultsCount.textContent = `找到 ${totalResults.toLocaleString()} 個結果`;
        
        if (totalResults > 0) {
            this.elements.exportBtn.style.display = 'flex';
        } else {
            this.elements.exportBtn.style.display = 'none';
        }
    }

    updatePagination() {
        const totalPages = Math.ceil(this.currentResults.length / this.resultsPerPage);
        
        if (totalPages <= 1) {
            this.elements.pagination.style.display = 'none';
            return;
        }

        this.elements.pagination.style.display = 'flex';
        this.elements.pageInfo.textContent = `第 ${this.currentPage} 頁，共 ${totalPages} 頁`;
        
        this.elements.prevPage.disabled = this.currentPage === 1;
        this.elements.nextPage.disabled = this.currentPage === totalPages;
    }

    changePage(direction) {
        const totalPages = Math.ceil(this.currentResults.length / this.resultsPerPage);
        const newPage = this.currentPage + direction;
        
        if (newPage >= 1 && newPage <= totalPages) {
            this.currentPage = newPage;
            this.displayResults();
            this.scrollToResults();
        }
    }

    scrollToResults() {
        this.elements.resultsContainer.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' 
        });
    }

    exportResults() {
        if (this.currentResults.length === 0) {
            this.showError('沒有資料可匯出');
            return;
        }

        const exportTitle = this.currentQuery 
            ? `YouTube搜尋結果_${this.currentQuery}` 
            : '熱門影片篩選結果';
            
        this.excelExporter.exportFilteredResults(
            this.currentResults,
            this.currentFilters,
            exportTitle
        );
    }

    showLoading(show) {
        try {
            this.elements.loadingSpinner.style.display = show ? 'block' : 'none';
            this.elements.searchBtn.disabled = show;
            
            if (show) {
                this.elements.searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 搜尋中...';
            } else {
                // 恢復按鈕文字
                this.updateSearchMode();
            }
        } catch (error) {
            console.error('Error in showLoading:', error);
            // 確保按鈕不會卡在disabled狀態
            if (!show && this.elements.searchBtn) {
                this.elements.searchBtn.disabled = false;
            }
        }
    }

    showError(message) {
        this.elements.errorMessage.style.display = 'block';
        this.elements.errorMessage.querySelector('span').textContent = message;
        
        setTimeout(() => {
            this.hideError();
        }, 10000);
    }

    hideError() {
        this.elements.errorMessage.style.display = 'none';
    }

    showSuccess(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.style.cssText = `
            background: #d4edda;
            color: #155724;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
        `;
        successDiv.innerHTML = `<i class="fas fa-check-circle"></i><span>${message}</span>`;
        
        this.elements.errorMessage.parentNode.insertBefore(successDiv, this.elements.errorMessage);
        
        setTimeout(() => {
            successDiv.remove();
        }, 3000);
    }

    showResults() {
        this.elements.resultsHeader.style.display = 'block';
    }

    hideResults() {
        this.elements.resultsHeader.style.display = 'none';
        this.elements.pagination.style.display = 'none';
        this.elements.resultsContainer.innerHTML = '';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new YouTubeSearchApp();
});