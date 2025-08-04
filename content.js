chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    if (request.action === 'createOrder') {
        console.log('Content script received order:', request);

        // Simulate order creation
        setTimeout(() => {
            sendResponse({
                success: true,
                message: 'Order created successfully!'
            });
        }, 1000);

        return true;
    }

    if (request.action === 'parseAndFillText') {
        // Use NLP engine for better parsing
        const nlpExtractor = new BuyerInfoExtractor();
        const parsedData = nlpExtractor.extract(request.selectedText);

        // Lưu data đã parse vào storage với flag autoFilled
        chrome.storage.local.set({
            buyerInfo: parsedData,
            autoFilled: true
        }, () => {
            // Hiển thị notification
            showNotification('🤖 NLP extraction completed!');
        });

        sendResponse({ success: true, data: parsedData });
        return true;
    }
});

function parseSelectedText(text) {
    console.log('Parsing text:', text);

    const lines = text.split('\n').map(line => line.trim()).filter(line => line);

    // Preprocessing: Phân loại từng dòng trước
    const classifiedLines = preprocessText(lines);
    console.log('Classified lines:', classifiedLines);

    const parsedData = {};

    // Fill data theo classification
    classifiedLines.forEach(item => {
        switch (item.type) {
            case 'email':
                parsedData.email = item.text;
                break;
            case 'phone':
                parsedData.phoneNumber = item.text;
                break;
            case 'name':
                if (!parsedData.fullName) parsedData.fullName = item.text;
                break;
            case 'address':
                if (!parsedData.addressLine1) {
                    parsedData.addressLine1 = item.text;
                } else if (!parsedData.addressLine2) {
                    parsedData.addressLine2 = item.text;
                }
                break;
            case 'city':
                if (!parsedData.city) parsedData.city = item.text;
                break;
            case 'state':
                if (!parsedData.stateProvince) parsedData.stateProvince = item.text;
                break;
            case 'country':
                if (!parsedData.country) parsedData.country = item.text;
                break;
            case 'zipcode':
                if (!parsedData.zipCode) parsedData.zipCode = item.text;
                break;
            case 'store':
                if (!parsedData.storeName) parsedData.storeName = item.text;
                break;
            case 'order':
                if (!parsedData.externalOrderNumber) parsedData.externalOrderNumber = item.text;
                break;
            case 'shipping':
                if (!parsedData.shippingCost) parsedData.shippingCost = item.text.replace(/[$,]/g, '');
                break;
        }
    });

    console.log('Parsed data:', parsedData);
    return parsedData;
}

function preprocessText(lines) {
    const classified = [];

    // Định nghĩa patterns với scoring
    const classifiers = [
        // Email - Ưu tiên cao nhất
        {
            type: 'email',
            patterns: [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/],
            keywords: [],
            score: 100
        },

        // Phone
        {
            type: 'phone',
            patterns: [
                /^[\+]?[(]?[\+]?\d{1,4}[)]?[-\s\.]?\d{1,4}[-\s\.]?\d{1,4}[-\s\.]?\d{1,9}$/,
                /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/,
                /\b\(\d{3}\)\s?\d{3}[-.\s]?\d{4}\b/
            ],
            keywords: ['phone', 'tel', 'mobile', 'contact'],
            score: 95
        },

        // Zip Code
        {
            type: 'zipcode',
            patterns: [
                /^\d{5}(-\d{4})?$/,
                /^\d{6}$/,
                /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/,
                /\b\d{5,6}\b/
            ],
            keywords: ['zip', 'postal', 'code'],
            score: 90
        },

        // Country
        {
            type: 'country',
            patterns: [/^(United States|USA|US|Vietnam|VN|Canada|CA|United Kingdom|UK|Việt Nam)$/i],
            keywords: ['country', 'nation'],
            score: 85
        },

        // Address - patterns cụ thể hơn
        {
            type: 'address',
            patterns: [
                /\d+.*(?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|way|blvd|boulevard)/i,
                /\d+.*(?:đường|phường|quận|huyện|thành phố|tp)/i,
                /^[\d\w\s,.-]+(?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|way)[\d\w\s,.-]*$/i
            ],
            keywords: ['address', 'street', 'road', 'đường'],
            score: 80
        },

        // City
        {
            type: 'city',
            patterns: [
                /(?:ho chi minh|hcm|tp hcm|saigon)/i,
                /(?:hanoi|ha noi|new york|los angeles|chicago)/i
            ],
            keywords: ['city', 'thành phố', 'tp'],
            score: 75
        },

        // State/Province
        {
            type: 'state',
            patterns: [
                /(?:california|ca|new york|ny|texas|tx)/i,
                /(?:tỉnh|province)/i
            ],
            keywords: ['state', 'province', 'tỉnh'],
            score: 70
        },

        // Order Number
        {
            type: 'order',
            patterns: [
                /^[A-Z0-9-]{8,20}$/,
                /#\d+/,
                /order[:\s]*[a-z0-9-]+/i
            ],
            keywords: ['order', 'reference', 'id', '#'],
            score: 65
        },

        // Store Name
        {
            type: 'store',
            patterns: [/^[a-zA-Z0-9\s&.-]{3,50}$/],
            keywords: ['store', 'shop', 'merchant', 'company'],
            score: 60
        },

        // Shipping Cost
        {
            type: 'shipping',
            patterns: [
                /\$\d+\.?\d{0,2}/,
                /\d+\.?\d{0,2}\s*(?:usd|vnd|đ)/i
            ],
            keywords: ['shipping', 'delivery', 'cost', 'fee', 'phí'],
            score: 55
        },

        // Name - Ưu tiên thấp nhất
        {
            type: 'name',
            patterns: [
                /^[A-Za-zÀ-ỹ\s]{2,50}$/,
                /^[A-Z][a-z]+\s+[A-Z][a-z]+/
            ],
            keywords: ['name', 'customer', 'buyer'],
            score: 50
        }
    ];

    lines.forEach(line => {
        let bestMatch = { type: 'unknown', score: 0, text: line };

        classifiers.forEach(classifier => {
            let score = 0;

            // Check patterns
            const patternMatch = classifier.patterns.some(pattern => pattern.test(line));
            if (patternMatch) {
                score += classifier.score;
            }

            // Check keywords
            const keywordMatch = classifier.keywords.some(keyword =>
                line.toLowerCase().includes(keyword.toLowerCase())
            );
            if (keywordMatch) {
                score += classifier.score * 0.3; // Keyword bonus
            }

            // Bonus cho exact match
            if (patternMatch && keywordMatch) {
                score += 20;
            }

            if (score > bestMatch.score) {
                bestMatch = {
                    type: classifier.type,
                    score: score,
                    text: line
                };
            }
        });

        classified.push(bestMatch);
    });

    return classified;
} function extractValueAfterKeyword(line, keyword) {
    const lowerLine = line.toLowerCase();
    const keywordIndex = lowerLine.indexOf(keyword);

    if (keywordIndex === -1) return null;

    // Lấy phần sau keyword
    let value = line.substring(keywordIndex + keyword.length);

    // Bỏ các ký tự đặc biệt ở đầu
    value = value.replace(/^[:\-\s]+/, '').trim();

    return value || null;
}

function showNotification(message, type = 'info') {
    // Color scheme based on notification type
    const colors = {
        info: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        success: 'linear-gradient(135deg, #56ab2f 0%, #a8e6cf 100%)',
        warning: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        error: 'linear-gradient(135deg, #fc466b 0%, #3f5efb 100%)'
    };

    // Tạo notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type] || colors.info};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        font-weight: 600;
        animation: slideInRight 0.3s ease;
        max-width: 350px;
        word-wrap: break-word;
    `;

    notification.textContent = message;
    document.body.appendChild(notification);

    // Thêm CSS animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    `;
    document.head.appendChild(style);

    // Tự động ẩn sau 3 giây
    setTimeout(() => {
        notification.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => {
            document.body.removeChild(notification);
            document.head.removeChild(style);
        }, 300);
    }, 3000);
}

console.log('Fullfill Tool content script loaded!');

// Check if we should auto-fill Merchize form on page load
window.addEventListener('load', function () {
    if (window.location.href.includes('seller.merchize.com/a/orders/create-order')) {
        console.log('Detected Merchize order creation page');

        // Try multiple times with increasing delays
        const attemptAutoFill = (attempt = 1, maxAttempts = 5) => {
            setTimeout(() => {
                chrome.storage.local.get(['orderData', 'shouldAutoFill'], function (result) {
                    if (result.shouldAutoFill && result.orderData) {
                        console.log(`Auto-fill attempt ${attempt}/${maxAttempts}`);

                        // Check if any form elements exist
                        const formElements = document.querySelectorAll('input, select, textarea');

                        if (formElements.length > 0) {
                            autoFillMerchizeForm(result.orderData);
                            // Clear the auto-fill flag after successful attempt
                            chrome.storage.local.remove('shouldAutoFill');
                        } else if (attempt < maxAttempts) {
                            console.log(`No form elements found, retrying in ${attempt * 1000}ms...`);
                            attemptAutoFill(attempt + 1, maxAttempts);
                        } else {
                            showNotification('⚠️ Could not find Merchize form. Please refresh the page and try again.', 'warning');
                            chrome.storage.local.remove('shouldAutoFill');
                        }
                    }
                });
            }, attempt * 1000); // Increasing delay: 1s, 2s, 3s, 4s, 5s
        };

        attemptAutoFill();
    }
});

function autoFillMerchizeForm(data) {
    try {
        console.log('🚀 Initializing Merchize form auto-fill...');

        // Create form filler instance
        const formFiller = new MerchizeFormFiller();

        // Execute auto-fill
        formFiller.autoFillForm(data).then(results => {
            // Show detailed notification based on results
            if (results.filledFields > 0) {
                showNotification(`✅ Auto-filled ${results.filledFields} fields successfully!`, 'success');
                console.log('Successfully filled fields:', results.foundFields);
            } else {
                showNotification(`⚠️ No form fields found. Please check if you're on the correct Merchize page.`, 'warning');
            }

            if (results.notFoundFields.length > 0) {
                console.log('Fields not found or missing data:', results.notFoundFields);
            }
        }).catch(error => {
            console.error('Error in form auto-fill:', error);
            showNotification('❌ Error auto-filling form. Please fill manually.', 'error');
        });

    } catch (error) {
        console.error('Error initializing MerchizeFormFiller:', error);
        showNotification('❌ Error auto-filling form. Please fill manually.', 'error');
    }
}