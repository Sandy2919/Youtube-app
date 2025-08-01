class YouTubeAPI {
    constructor() {
        this.apiKey = localStorage.getItem('youtube_api_key') || '';
        this.baseUrl = 'https://www.googleapis.com/youtube/v3';
        this.maxResults = 50;
        this.nextPageToken = '';
        this.allResults = [];
    }

    setApiKey(apiKey) {
        this.apiKey = apiKey;
        localStorage.setItem('youtube_api_key', apiKey);
    }

    getApiKey() {
        return this.apiKey;
    }

    buildSearchUrl(query = '', filters = {}, pageToken = '') {
        // 決定搜尋模式
        const searchMode = this.determineSearchMode(query, filters);
        
        switch (searchMode) {
            case 'popular': // 模式二：僅篩選條件（探索模式）- 使用熱門影片
                return this.buildPopularVideosUrl(filters, pageToken);
                
            case 'search': // 模式一和三：有關鍵字的搜尋
                return this.buildKeywordSearchUrl(query, filters, pageToken);
                
            default:
                return this.buildPopularVideosUrl(filters, pageToken);
        }
    }

    determineSearchMode(query, filters) {
        const hasKeyword = query && query.trim().length > 0;
        const hasTimeFilter = filters.publishedAfter;
        
        if (!hasKeyword && !hasTimeFilter) {
            return 'popular'; // 探索模式：使用熱門影片
        } else if (hasKeyword) {
            return 'search'; // 關鍵字搜尋模式
        } else {
            return 'search'; // 有時間篩選時使用搜尋API
        }
    }

    buildKeywordSearchUrl(query, filters, pageToken) {
        const searchQuery = query && query.trim() ? query.trim() : '*';
        
        const params = new URLSearchParams({
            part: 'snippet',
            type: 'video',
            maxResults: this.maxResults,
            key: this.apiKey,
            order: query && query.trim() ? 'relevance' : 'viewCount',
            q: searchQuery
        });

        if (pageToken) {
            params.append('pageToken', pageToken);
        }

        if (filters.publishedAfter) {
            params.append('publishedAfter', filters.publishedAfter);
        }

        if (filters.categoryId) {
            params.append('videoCategoryId', filters.categoryId);
        }

        return `${this.baseUrl}/search?${params.toString()}`;
    }

    buildPopularVideosUrl(filters = {}, pageToken = '') {
        const params = new URLSearchParams({
            part: 'snippet,statistics,contentDetails',
            chart: 'mostPopular',
            maxResults: this.maxResults,
            key: this.apiKey,
            regionCode: 'TW' // 設定為台灣地區
        });

        if (pageToken) {
            params.append('pageToken', pageToken);
        }

        if (filters.categoryId) {
            params.append('videoCategoryId', filters.categoryId);
        }

        return `${this.baseUrl}/videos?${params.toString()}`;
    }

    buildVideosUrl(videoIds) {
        const params = new URLSearchParams({
            part: 'statistics,contentDetails',
            id: videoIds.join(','),
            key: this.apiKey
        });

        return `${this.baseUrl}/videos?${params.toString()}`;
    }

    getPublishedAfterDate(timeFilter) {
        if (!timeFilter) return null;

        const now = new Date();
        const timeMap = {
            '1h': 1 * 60 * 60 * 1000,
            '3h': 3 * 60 * 60 * 1000,
            '6h': 6 * 60 * 60 * 1000,
            '12h': 12 * 60 * 60 * 1000,
            '24h': 24 * 60 * 60 * 1000,
            '3d': 3 * 24 * 60 * 60 * 1000,
            '5d': 5 * 24 * 60 * 60 * 1000,
            '7d': 7 * 24 * 60 * 60 * 1000
        };

        const timeOffset = timeMap[timeFilter];
        if (!timeOffset) return null;

        const publishedAfter = new Date(now.getTime() - timeOffset);
        return publishedAfter.toISOString();
    }

    async searchVideos(query = '', filters = {}) {
        if (!this.apiKey) {
            throw new Error('請先設定 YouTube API 金鑰');
        }

        try {
            this.allResults = [];
            this.nextPageToken = '';

            const searchFilters = {};
            if (filters.timeFilter) {
                searchFilters.publishedAfter = this.getPublishedAfterDate(filters.timeFilter);
            }
            if (filters.categoryFilter) {
                searchFilters.categoryId = filters.categoryFilter;
            }

            // 判斷搜尋模式並記錄
            const searchMode = this.determineSearchMode(query, searchFilters);
            console.log('Search Mode:', searchMode, 'Query:', query, 'Filters:', searchFilters);

            let searchResults = await this.performSearch(query, searchFilters);
            let allVideos = [...searchResults.items];

            // 根據搜尋模式決定翻頁策略
            const maxPages = searchMode === 'popular' ? 2 : (query.trim() ? 3 : 4);
            let pageCount = 1;

            while (searchResults.nextPageToken && allVideos.length < 200 && pageCount < maxPages) {
                searchResults = await this.performSearch(query, searchFilters, searchResults.nextPageToken);
                allVideos = [...allVideos, ...searchResults.items];
                pageCount++;
            }

            if (allVideos.length === 0) {
                return {
                    items: [],
                    totalResults: 0,
                    nextPageToken: null,
                    searchMode: searchMode
                };
            }

            let combinedResults;
            
            // 檢查是否使用熱門影片API（已包含完整資料）
            if (searchMode === 'popular' && allVideos[0] && allVideos[0].statistics) {
                combinedResults = this.formatPopularVideos(allVideos);
            } else {
                // 使用搜尋API，需要額外獲取影片詳情
                const videoIds = allVideos.map(item => item.id.videoId);
                const videoDetails = await this.getVideoDetails(videoIds);
                combinedResults = this.combineVideoData(allVideos, videoDetails);
            }
            
            let filteredResults = combinedResults;
            if (filters.viewsFilter && parseInt(filters.viewsFilter) > 0) {
                filteredResults = this.filterByViews(filteredResults, parseInt(filters.viewsFilter));
            }
            
            if (filters.durationFilter) {
                filteredResults = this.filterByDuration(filteredResults, filters.durationFilter);
            }

            this.allResults = filteredResults;

            return {
                items: filteredResults,
                totalResults: filteredResults.length,
                nextPageToken: null,
                searchMode: searchMode,
                originalQuery: query
            };

        } catch (error) {
            console.error('Search error:', error);
            if (error.message.includes('quotaExceeded')) {
                throw new Error('API 配額已用完，請稍後再試或使用其他 API 金鑰');
            } else if (error.message.includes('keyInvalid')) {
                throw new Error('API 金鑰無效，請檢查您的金鑰設定');
            } else if (error.message.includes('forbidden')) {
                throw new Error('API 金鑰沒有權限，請確認 YouTube Data API v3 已啟用');
            }
            throw new Error(`搜尋失敗: ${error.message}`);
        }
    }

    async performSearch(query, filters, pageToken = '') {
        const url = this.buildSearchUrl(query, filters, pageToken);
        console.log('API Request URL:', url);
        
        const response = await fetch(url);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('API Error:', errorData);
            throw new Error(errorData.error?.message || `HTTP ${response.status}`);
        }

        const data = await response.json();
        console.log('API Response:', data);
        return data;
    }

    async getVideoDetails(videoIds) {
        if (videoIds.length === 0) return [];

        const batchSize = 50;
        const batches = [];
        
        for (let i = 0; i < videoIds.length; i += batchSize) {
            batches.push(videoIds.slice(i, i + batchSize));
        }

        const allDetails = [];
        for (const batch of batches) {
            const url = this.buildVideosUrl(batch);
            const response = await fetch(url);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error?.message || `HTTP ${response.status}`);
            }

            const data = await response.json();
            allDetails.push(...data.items);
        }

        return allDetails;
    }

    formatPopularVideos(videos) {
        return videos.map(item => {
            return {
                id: item.id,
                title: item.snippet.title,
                description: item.snippet.description,
                channelTitle: item.snippet.channelTitle,
                publishedAt: item.snippet.publishedAt,
                thumbnails: item.snippet.thumbnails,
                viewCount: parseInt(item.statistics.viewCount || 0),
                likeCount: parseInt(item.statistics.likeCount || 0),
                duration: item.contentDetails.duration,
                url: `https://www.youtube.com/watch?v=${item.id}`
            };
        });
    }

    combineVideoData(searchResults, videoDetails) {
        const detailsMap = new Map();
        videoDetails.forEach(detail => {
            detailsMap.set(detail.id, detail);
        });

        return searchResults.map(item => {
            const details = detailsMap.get(item.id.videoId);
            return {
                id: item.id.videoId,
                title: item.snippet.title,
                description: item.snippet.description,
                channelTitle: item.snippet.channelTitle,
                publishedAt: item.snippet.publishedAt,
                thumbnails: item.snippet.thumbnails,
                viewCount: details ? parseInt(details.statistics.viewCount || 0) : 0,
                likeCount: details ? parseInt(details.statistics.likeCount || 0) : 0,
                duration: details ? details.contentDetails.duration : '',
                url: `https://www.youtube.com/watch?v=${item.id.videoId}`
            };
        });
    }

    filterByViews(videos, minViews) {
        return videos.filter(video => video.viewCount >= minViews);
    }

    filterByDuration(videos, durationType) {
        return videos.filter(video => {
            const durationInSeconds = this.parseDurationToSeconds(video.duration);
            
            switch (durationType) {
                case 'short': // Shorts: 60秒以下
                    return durationInSeconds <= 60;
                case 'medium': // 短片: 1-5分鐘
                    return durationInSeconds > 60 && durationInSeconds <= 300;
                case 'medium-long': // 中等長度: 5-20分鐘
                    return durationInSeconds > 300 && durationInSeconds <= 1200;
                case 'long': // 長影片: 20分鐘以上
                    return durationInSeconds > 1200;
                default:
                    return true;
            }
        });
    }

    parseDurationToSeconds(duration) {
        if (!duration) return 0;
        
        // YouTube API 返回的時長格式: PT4M13S (4分13秒)
        const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (!match) return 0;

        const hours = parseInt(match[1]) || 0;
        const minutes = parseInt(match[2]) || 0;
        const seconds = parseInt(match[3]) || 0;

        return hours * 3600 + minutes * 60 + seconds;
    }

    formatDuration(duration) {
        if (!duration) return '';
        
        const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (!match) return '';

        const hours = parseInt(match[1]) || 0;
        const minutes = parseInt(match[2]) || 0;
        const seconds = parseInt(match[3]) || 0;

        if (hours > 0) {
            return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        } else {
            return `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
    }

    formatViewCount(viewCount) {
        if (viewCount >= 1000000) {
            return `${(viewCount / 1000000).toFixed(1)}M`;
        } else if (viewCount >= 1000) {
            return `${(viewCount / 1000).toFixed(1)}K`;
        }
        return viewCount.toString();
    }

    formatPublishedDate(publishedAt) {
        const now = new Date();
        const published = new Date(publishedAt);
        const diffInHours = Math.floor((now - published) / (1000 * 60 * 60));

        if (diffInHours < 24) {
            return `${diffInHours} 小時前`;
        } else if (diffInHours < 24 * 7) {
            return `${Math.floor(diffInHours / 24)} 天前`;
        } else if (diffInHours < 24 * 30) {
            return `${Math.floor(diffInHours / (24 * 7))} 週前`;
        } else if (diffInHours < 24 * 365) {
            return `${Math.floor(diffInHours / (24 * 30))} 個月前`;
        } else {
            return `${Math.floor(diffInHours / (24 * 365))} 年前`;
        }
    }

    getAllResults() {
        return this.allResults;
    }
}