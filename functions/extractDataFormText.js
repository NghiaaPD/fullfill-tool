/**
 * Lightweight NLP Engine for Buyer Information Extraction
 * Custom solution inspired by compromise.js but optimized for our use case
 */

class BuyerInfoExtractor {
    constructor() {
        this.patterns = this.initializePatterns();
        this.entityTypes = this.initializeEntityTypes();
    }

    initializePatterns() {
        return {
            // Email patterns
            email: [
                /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g
            ],

            // Phone patterns
            phone: [
                /(\+\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
                /(\+\d{1,3}[-.\s]?)?\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/g,
                /(\+\d{1,3}[-.\s]?)?\d{4}[-.\s]?\d{3}[-.\s]?\d{3}/g
            ],

            // Address patterns
            address: [
                /\d+\s+[A-Za-z0-9\s,.-]+(?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|way|blvd|boulevard|place|pl)/i,
                /\d+.*(?:đường|phường|quận|huyện|thành phố|tp|tỉnh)/i,
                /\d+[A-Za-z0-9\s,.-]+(?:P\.|Q\.|Ward|District)/i
            ],

            // Zip code patterns
            zipCode: [
                /\b\d{5}(-\d{4})?\b/,
                /\b\d{6}\b/,
                /\b[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/
            ],

            // Name patterns (more sophisticated)
            personName: [
                /\b[A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/,
                /\b[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+/
            ],

            // Money/Cost patterns
            money: [
                /\$\d+(?:\.\d{2})?/,
                /\d+(?:\.\d{2})?\s*(?:USD|usd|VND|vnd|đ|dong)/,
                /\d+[,.]?\d*\s*(?:dollars?|cents?)/i
            ]
        };
    }

    initializeEntityTypes() {
        return {
            // Places (cities, states, countries)
            cities: [
                'ho chi minh', 'hcm', 'saigon', 'hanoi', 'ha noi', 'da nang', 'can tho',
                'new york', 'los angeles', 'chicago', 'houston', 'phoenix', 'philadelphia',
                'san antonio', 'san diego', 'dallas', 'san jose', 'austin', 'jacksonville',
                'toronto', 'vancouver', 'montreal', 'calgary', 'ottawa', 'edmonton'
            ],

            states: [
                'california', 'ca', 'texas', 'tx', 'florida', 'fl', 'new york', 'ny',
                'pennsylvania', 'pa', 'illinois', 'il', 'ohio', 'oh', 'georgia', 'ga',
                'north carolina', 'nc', 'michigan', 'mi', 'new jersey', 'nj', 'virginia', 'va',
                'ontario', 'british columbia', 'bc', 'alberta', 'ab', 'quebec', 'qc'
            ],

            countries: [
                'united states', 'usa', 'us', 'america', 'vietnam', 'vn', 'việt nam',
                'canada', 'ca', 'united kingdom', 'uk', 'england', 'australia', 'au'
            ],

            // Address keywords
            addressKeywords: [
                'street', 'st', 'avenue', 'ave', 'road', 'rd', 'drive', 'dr', 'lane', 'ln',
                'way', 'boulevard', 'blvd', 'place', 'pl', 'court', 'ct', 'circle', 'cir',
                'đường', 'phường', 'quận', 'huyện', 'thành phố', 'tp', 'tỉnh', 'ward', 'district'
            ],

            // Name prefixes/suffixes
            namePrefixes: ['mr', 'mrs', 'ms', 'dr', 'prof', 'sir', 'madam'],
            nameSuffixes: ['jr', 'sr', 'ii', 'iii', 'iv', 'phd', 'md']
        };
    }

    // Main extraction method
    extract(text) {
        console.log('🤖 Extractor analyzing:', text);

        const sentences = this.tokenize(text);
        const entities = this.findEntities(sentences);
        const classified = this.classifyEntities(entities);

        console.log('📊 Extracted entities:', classified);
        return this.mapToFormFields(classified);
    }

    // Tokenize text into sentences and clean
    tokenize(text) {
        return text.split(/\r?\n/)
            .map(line => line.trim())
            .filter(line => line.length > 0)
            .map(line => ({
                original: line,
                normalized: this.normalize(line),
                tokens: line.split(/\s+/)
            }));
    }

    // Normalize text (lowercase, remove special chars)
    normalize(text) {
        return text.toLowerCase()
            .replace(/[^\w\s@.-]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    // Find entities using patterns
    findEntities(sentences) {
        const entities = [];

        sentences.forEach((sentence, index) => {
            // Check each pattern type
            Object.entries(this.patterns).forEach(([type, patterns]) => {
                patterns.forEach(pattern => {
                    const matches = sentence.original.match(pattern);
                    if (matches) {
                        matches.forEach(match => {
                            entities.push({
                                type: type,
                                value: match.trim(),
                                sentence: sentence.original,
                                confidence: this.calculateConfidence(type, match, sentence),
                                position: index
                            });
                        });
                    }
                });
            });

            // Check for place names
            this.findPlaces(sentence, entities, index);
        });

        return entities;
    }

    // Find places using entity lists
    findPlaces(sentence, entities, position) {
        const normalized = sentence.normalized;

        // Check cities
        this.entityTypes.cities.forEach(city => {
            if (normalized.includes(city)) {
                entities.push({
                    type: 'city',
                    value: this.extractOriginalCase(sentence.original, city),
                    sentence: sentence.original,
                    confidence: 0.8,
                    position: position
                });
            }
        });

        // Check states
        this.entityTypes.states.forEach(state => {
            if (normalized.includes(state)) {
                entities.push({
                    type: 'state',
                    value: this.extractOriginalCase(sentence.original, state),
                    sentence: sentence.original,
                    confidence: 0.7,
                    position: position
                });
            }
        });

        // Check countries
        this.entityTypes.countries.forEach(country => {
            if (normalized.includes(country)) {
                entities.push({
                    type: 'country',
                    value: this.extractOriginalCase(sentence.original, country),
                    sentence: sentence.original,
                    confidence: 0.9,
                    position: position
                });
            }
        });
    }

    // Extract original case from sentence
    extractOriginalCase(original, searchTerm) {
        const regex = new RegExp(searchTerm.replace(/\s+/g, '\\s+'), 'gi');
        const match = original.match(regex);
        return match ? match[0] : searchTerm;
    }

    // Calculate confidence score
    calculateConfidence(type, match, sentence) {
        let confidence = 0.5;

        // Base confidence by type
        const baseConfidence = {
            email: 0.95,
            phone: 0.9,
            zipCode: 0.85,
            address: 0.7,
            personName: 0.6,
            money: 0.8
        };

        confidence = baseConfidence[type] || 0.5;

        // Boost confidence based on context
        const contextKeywords = {
            email: ['email', 'e-mail', 'mail', 'contact'],
            phone: ['phone', 'tel', 'mobile', 'call', 'number'],
            address: ['address', 'street', 'live', 'ship', 'delivery'],
            personName: ['name', 'customer', 'buyer', 'recipient'],
            money: ['cost', 'price', 'fee', 'shipping', 'total']
        };

        if (contextKeywords[type]) {
            const hasContext = contextKeywords[type].some(keyword =>
                sentence.normalized.includes(keyword)
            );
            if (hasContext) confidence += 0.1;
        }

        return Math.min(confidence, 1.0);
    }

    // Classify and deduplicate entities
    classifyEntities(entities) {
        // Group by type and sort by confidence
        const grouped = {};
        entities.forEach(entity => {
            if (!grouped[entity.type]) grouped[entity.type] = [];
            grouped[entity.type].push(entity);
        });

        // Get best entity for each type
        const classified = {};
        Object.entries(grouped).forEach(([type, entityList]) => {
            const best = entityList.sort((a, b) => b.confidence - a.confidence)[0];
            classified[type] = best;
        });

        return classified;
    }

    // Map to form fields
    mapToFormFields(classified) {
        const formData = {};

        if (classified.email) {
            formData.email = classified.email.value;
        }

        if (classified.phone) {
            formData.phoneNumber = classified.phone.value;
        }

        if (classified.personName) {
            formData.fullName = classified.personName.value;
        }

        if (classified.address) {
            formData.addressLine1 = classified.address.value;
        }

        if (classified.city) {
            formData.city = classified.city.value;
        }

        if (classified.state) {
            formData.stateProvince = classified.state.value;
        }

        if (classified.country) {
            formData.country = classified.country.value;
        }

        if (classified.zipCode) {
            formData.zipCode = classified.zipCode.value;
        }

        if (classified.money) {
            formData.shippingCost = classified.money.value.replace(/[$,]/g, '');
        }

        return formData;
    }

    // Advanced name detection using linguistic rules
    findPersonNames(text) {
        const names = [];
        const sentences = text.split(/[.!?]+/);

        sentences.forEach(sentence => {
            // Look for capitalized word patterns
            const words = sentence.trim().split(/\s+/);

            for (let i = 0; i < words.length - 1; i++) {
                const current = words[i];
                const next = words[i + 1];

                // Check if both words start with capital and are reasonable length
                if (this.isCapitalized(current) && this.isCapitalized(next) &&
                    current.length > 1 && next.length > 1 &&
                    !this.isCommonWord(current) && !this.isCommonWord(next)) {

                    const fullName = `${current} ${next}`;
                    names.push({
                        type: 'personName',
                        value: fullName,
                        confidence: 0.7
                    });
                }
            }
        });

        return names;
    }

    isCapitalized(word) {
        return word.charAt(0) === word.charAt(0).toUpperCase();
    }

    isCommonWord(word) {
        const commonWords = [
            'The', 'This', 'That', 'And', 'But', 'Or', 'For', 'Nor', 'So', 'Yet',
            'Street', 'Avenue', 'Road', 'Drive', 'Lane', 'City', 'State', 'Country'
        ];
        return commonWords.includes(word);
    }
}

// Export for use in content script
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BuyerInfoExtractor;
} else {
    window.BuyerInfoExtractor = BuyerInfoExtractor;
}
