class ExcelExporter {
    constructor() {
        this.workbook = null;
    }

    exportToExcel(videos, searchQuery = '') {
        if (!videos || videos.length === 0) {
            alert('沒有資料可匯出');
            return;
        }

        try {
            const worksheetData = this.prepareWorksheetData(videos);
            
            this.workbook = XLSX.utils.book_new();
            
            const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
            
            this.setColumnWidths(worksheet);
            this.styleHeaders(worksheet);
            
            XLSX.utils.book_append_sheet(this.workbook, worksheet, 'YouTube搜尋結果');
            
            const fileName = this.generateFileName(searchQuery);
            XLSX.writeFile(this.workbook, fileName);
            
            console.log(`已匯出 ${videos.length} 筆資料至 ${fileName}`);
            
        } catch (error) {
            console.error('Excel export error:', error);
            alert('匯出失敗，請稍後再試');
        }
    }

    prepareWorksheetData(videos) {
        const headers = [
            '影片標題',
            '頻道名稱', 
            '影片網址',
            '上傳時間',
            '觀看次數',
            '影片時長',
            '描述',
            '按讚數',
            '發布日期時間'
        ];

        const data = [headers];

        videos.forEach(video => {
            const row = [
                this.cleanText(video.title),
                this.cleanText(video.channelTitle),
                video.url,
                this.formatDate(video.publishedAt),
                video.viewCount,
                this.formatDuration(video.duration),
                this.cleanText(video.description),
                video.likeCount || 0,
                video.publishedAt
            ];
            data.push(row);
        });

        return data;
    }

    cleanText(text) {
        if (!text) return '';
        
        return text
            .replace(/[\r\n\t]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 32767);
    }

    formatDate(dateString) {
        if (!dateString) return '';
        
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('zh-TW', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (error) {
            return dateString;
        }
    }

    formatDuration(duration) {
        if (!duration) return '';
        
        try {
            const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
            if (!match) return duration;

            const hours = parseInt(match[1]) || 0;
            const minutes = parseInt(match[2]) || 0;
            const seconds = parseInt(match[3]) || 0;

            if (hours > 0) {
                return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            } else {
                return `${minutes}:${seconds.toString().padStart(2, '0')}`;
            }
        } catch (error) {
            return duration;
        }
    }

    setColumnWidths(worksheet) {
        const columnWidths = [
            { wch: 50 }, // 影片標題
            { wch: 25 }, // 頻道名稱
            { wch: 45 }, // 影片網址
            { wch: 18 }, // 上傳時間
            { wch: 12 }, // 觀看次數
            { wch: 10 }, // 影片時長
            { wch: 60 }, // 描述
            { wch: 10 }, // 按讚數
            { wch: 20 }  // 發布日期時間
        ];

        worksheet['!cols'] = columnWidths;
    }

    styleHeaders(worksheet) {
        const headerStyle = {
            font: { bold: true, color: { rgb: "FFFFFF" } },
            fill: { fgColor: { rgb: "4472C4" } },
            alignment: { horizontal: "center", vertical: "center" },
            border: {
                top: { style: "thin", color: { rgb: "000000" } },
                bottom: { style: "thin", color: { rgb: "000000" } },
                left: { style: "thin", color: { rgb: "000000" } },
                right: { style: "thin", color: { rgb: "000000" } }
            }
        };

        const headerCells = ['A1', 'B1', 'C1', 'D1', 'E1', 'F1', 'G1', 'H1', 'I1'];
        
        headerCells.forEach(cellAddress => {
            if (!worksheet[cellAddress]) worksheet[cellAddress] = {};
            worksheet[cellAddress].s = headerStyle;
        });
    }

    generateFileName(searchQuery = '') {
        const now = new Date();
        const timestamp = now.toISOString()
            .replace(/[:\-T]/g, '')
            .split('.')[0];
        
        let fileName = `YouTube搜尋結果_${timestamp}.xlsx`;
        
        if (searchQuery.trim()) {
            const cleanQuery = searchQuery
                .replace(/[^\w\s\u4e00-\u9fff]/g, '')
                .replace(/\s+/g, '_')
                .substring(0, 20);
            
            if (cleanQuery) {
                fileName = `YouTube_${cleanQuery}_${timestamp}.xlsx`;
            }
        }
        
        return fileName;
    }

    exportFilteredResults(videos, filters, searchQuery) {
        if (!videos || videos.length === 0) {
            alert('沒有資料可匯出');
            return;
        }

        const metadata = this.generateMetadata(filters, searchQuery, videos.length);
        const worksheetData = this.prepareWorksheetDataWithMetadata(videos, metadata);
        
        try {
            this.workbook = XLSX.utils.book_new();
            
            const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
            
            this.setColumnWidths(worksheet);
            this.styleHeaders(worksheet, metadata.length + 2);
            
            XLSX.utils.book_append_sheet(this.workbook, worksheet, 'YouTube搜尋結果');
            
            const fileName = this.generateFileName(searchQuery);
            XLSX.writeFile(this.workbook, fileName);
            
            console.log(`已匯出 ${videos.length} 筆資料至 ${fileName}`);
            
        } catch (error) {
            console.error('Excel export error:', error);
            alert('匯出失敗，請稍後再試');
        }
    }

    generateMetadata(filters, searchQuery, resultCount) {
        const metadata = [];
        const now = new Date();
        
        metadata.push(['匯出時間:', now.toLocaleString('zh-TW')]);
        metadata.push(['搜尋關鍵字:', searchQuery || '無（探索模式）']);
        metadata.push(['總結果數:', resultCount]);
        
        // 添加搜尋模式資訊
        let searchModeDesc = '探索模式';
        if (searchQuery && searchQuery.trim()) {
            if (filters.timeFilter || filters.categoryFilter || 
                (filters.viewsFilter && parseInt(filters.viewsFilter) > 0) || 
                filters.durationFilter) {
                searchModeDesc = '混合搜尋（關鍵字 + 篩選條件）';
            } else {
                searchModeDesc = '關鍵字搜尋';
            }
        } else if (filters.timeFilter || filters.categoryFilter || 
                   (filters.viewsFilter && parseInt(filters.viewsFilter) > 0) || 
                   filters.durationFilter) {
            searchModeDesc = '篩選模式';
        }
        metadata.push(['搜尋模式:', searchModeDesc]);
        
        if (filters.timeFilter) {
            const timeLabels = {
                '1h': '1小時內',
                '3h': '3小時內',
                '6h': '6小時內',
                '12h': '12小時內',
                '24h': '24小時內', 
                '3d': '3天內',
                '5d': '5天內',
                '7d': '7天內'
            };
            metadata.push(['時間篩選:', timeLabels[filters.timeFilter] || filters.timeFilter]);
        }
        
        if (filters.viewsFilter && parseInt(filters.viewsFilter) > 0) {
            metadata.push(['觀看次數篩選:', `大於 ${parseInt(filters.viewsFilter).toLocaleString()} 次`]);
        }

        if (filters.categoryFilter) {
            const categoryNames = {
                '1': '電影與動畫', '2': '汽車與車輛', '10': '音樂', '15': '寵物與動物',
                '17': '運動', '19': '旅遊與活動', '20': '遊戲', '22': '人物與網誌',
                '23': '喜劇', '24': '娛樂', '25': '新聞與政治', '26': '操作說明與風格',
                '27': '教育', '28': '科學與技術'
            };
            metadata.push(['影片分類:', categoryNames[filters.categoryFilter] || '其他']);
        }

        if (filters.durationFilter) {
            const durationNames = {
                'short': '短影音 (Shorts)：60秒以下',
                'medium': '短片：1-5分鐘',
                'medium-long': '中等長度：5-20分鐘',
                'long': '長影片：20分鐘以上'
            };
            metadata.push(['影片長度篩選:', durationNames[filters.durationFilter] || '不限制']);
        }
        
        metadata.push(['']); // 空行分隔
        
        return metadata;
    }

    prepareWorksheetDataWithMetadata(videos, metadata) {
        const headers = [
            '影片標題',
            '頻道名稱',
            '影片網址', 
            '上傳時間',
            '觀看次數',
            '影片時長',
            '描述',
            '按讚數',
            '發布日期時間'
        ];

        const data = [...metadata, headers];

        videos.forEach(video => {
            const row = [
                this.cleanText(video.title),
                this.cleanText(video.channelTitle),
                video.url,
                this.formatDate(video.publishedAt),
                video.viewCount,
                this.formatDuration(video.duration),
                this.cleanText(video.description),
                video.likeCount || 0,
                video.publishedAt
            ];
            data.push(row);
        });

        return data;
    }
}