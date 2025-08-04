/**
 * Merchize Form Auto-Fill Engine
 * Handles intelligent form field detection and auto-filling
 */

class MerchizeFormFiller {
    constructor() {
        this.fieldMappings = {
            // Email field - first input in the form
            email: {
                selectors: [
                    'input[name="email"]',
                    'input[id="edit_order_buyer_detail_email"]',
                    'input[type="email"]',
                    'input[placeholder*="email" i]',
                    '#customer_email'
                ],
                value: null
            },
            // Full name - under "Shipping address" section
            fullName: {
                selectors: [
                    'input[name="full_name"]',
                    'input[id="edit_order_buyer_detail_name"]',
                    'input[placeholder*="Full name" i]',
                    'input[name*="name"]',
                    'input[id*="name"]',
                    '#customer_name'
                ],
                value: null
            },
            // Address line 1
            addressLine1: {
                selectors: [
                    'input[name="address"]',
                    'input[id="edit_order_buyer_detail_add1"]',
                    'input[placeholder*="Address line 1" i]',
                    'input[name*="address"]',
                    'input[id*="address"]',
                    '#customer_address'
                ],
                value: null
            },
            // Address line 2 (Optional)
            addressLine2: {
                selectors: [
                    'input[name="address2"]',
                    'input[id="edit_order_buyer_detail_add2"]',
                    'input[placeholder*="Address line 2" i]',
                    'input[name*="address2"]'
                ],
                value: null
            },
            // City
            city: {
                selectors: [
                    'input[name="city"]',
                    'input[id="edit_order_buyer_detail_city"]',
                    'input[placeholder*="City" i]',
                    'input[name*="city"]',
                    'input[id*="city"]',
                    '#customer_city'
                ],
                value: null
            },
            // Zip code
            zipCode: {
                selectors: [
                    'input[name="postal_code"]',
                    'input[id="edit_order_buyer_detail_zip"]',
                    'input[placeholder*="Zip code" i]',
                    'input[name*="zip"]',
                    'input[name*="postal"]',
                    '#customer_zip_code'
                ],
                value: null
            },
            // State/Province
            stateProvince: {
                selectors: [
                    'input[name="province"]',
                    'input[id="edit_order_buyer_detail_states"]',
                    'input[placeholder*="State" i]',
                    'input[placeholder*="Province" i]',
                    'input[name*="state"]',
                    'select[name*="state"]',
                    '#customer_state'
                ],
                value: null
            },
            // Country
            country: {
                selectors: [
                    'select[name="country_code"]',
                    'select[id="edit_order_buyer_detail_country"]',
                    'select[name*="country"]',
                    'select[id*="country"]',
                    'select:has(option[value*="Vietnam"])',
                    'select:has(option:contains("Vietnam"))',
                    'input[placeholder*="Country" i]',
                    'input[name*="country"]'
                ],
                value: null
            },
            // Phone number
            phoneNumber: {
                selectors: [
                    'input[name="phone"]',
                    'input[id="edit_order_buyer_detail_phone"]',
                    'input[placeholder*="Phone" i]',
                    'input[type="tel"]',
                    'input[name*="phone"]',
                    '#customer_phone'
                ],
                value: null
            },
            // Shipping cost
            shippingCost: {
                selectors: [
                    'input[id="edit_order_buyer_detail_ship_cost"]',
                    'input[placeholder*="Shipping cost (paid by buyer)" i]',
                    'input[placeholder*="Shipping cost" i]',
                    'input[name*="shipping"]'
                ],
                value: null
            },
            // External order number
            externalOrderNumber: {
                selectors: [
                    'input[name="external_order_number"]',
                    'input[placeholder*="External order number" i]',
                    'input[name*="order"]',
                    'input[name*="external"]'
                ],
                value: null
            },
            // Store name
            storeName: {
                selectors: [
                    'input[name="store_name"]',
                    'input[placeholder*="Store name" i]',
                    'input[name*="store"]'
                ],
                value: null
            }
        };
    }

    /**
     * Main function to auto-fill Merchize form
     * @param {Object} data - Form data from extension popup
     * @returns {Object} - Results of the fill operation
     */
    async autoFillForm(data) {
        try {
            console.log('🚀 Starting Merchize form auto-fill with data:', data);

            // Update field mappings with actual data
            this.updateFieldMappings(data);

            const results = {
                filledFields: 0,
                foundFields: [],
                notFoundFields: [],
                errors: []
            };

            // Try to fill each field
            for (const [fieldName, config] of Object.entries(this.fieldMappings)) {
                if (!config.value) {
                    results.notFoundFields.push(`${fieldName} (no data)`);
                    continue;
                }

                const fillResult = await this.fillField(fieldName, config);

                if (fillResult.success) {
                    results.filledFields++;
                    results.foundFields.push(`${fieldName} → ${fillResult.selector}`);
                    console.log(`✅ Filled ${fieldName} with "${config.value}" using: ${fillResult.selector}`);
                } else {
                    results.notFoundFields.push(`${fieldName} (${config.selectors[0]})`);
                    console.log(`❌ Could not find element for ${fieldName}. Tried selectors:`, config.selectors);
                }
            }

            // Log debug information
            this.logDebugInfo();

            return results;

        } catch (error) {
            console.error('❌ Error in MerchizeFormFiller:', error);
            throw error;
        }
    }

    /**
     * Update field mappings with actual data values
     * @param {Object} data - Form data
     */
    updateFieldMappings(data) {
        this.fieldMappings.email.value = data.email;
        this.fieldMappings.fullName.value = data.fullName;
        this.fieldMappings.addressLine1.value = data.addressLine1;
        this.fieldMappings.addressLine2.value = data.addressLine2;
        this.fieldMappings.city.value = data.city;
        this.fieldMappings.zipCode.value = data.zipCode;
        this.fieldMappings.stateProvince.value = data.stateProvince;
        this.fieldMappings.country.value = data.country;
        this.fieldMappings.phoneNumber.value = data.phoneNumber;
        this.fieldMappings.shippingCost.value = data.shippingCost;
        this.fieldMappings.externalOrderNumber.value = data.externalOrderNumber;
        this.fieldMappings.storeName.value = data.storeName;
    }

    /**
     * Fill a single field using multiple strategies
     * @param {string} fieldName - Name of the field
     * @param {Object} config - Field configuration
     * @returns {Object} - Fill result
     */
    async fillField(fieldName, config) {
        let element = null;
        let usedSelector = null;

        // Strategy 1: Try standard CSS selectors
        element = this.findElementBySelectors(config.selectors);
        if (element) {
            usedSelector = element.usedSelector;
            element = element.element;
        }

        // Strategy 2: Context-based search
        if (!element) {
            const contextResult = this.findElementByContext(fieldName);
            if (contextResult) {
                element = contextResult.element;
                usedSelector = contextResult.selector;
            }
        }

        // Strategy 3: Advanced search for specific fields
        if (!element && fieldName === 'externalOrderNumber') {
            const advancedResult = this.findExternalOrderField();
            if (advancedResult) {
                element = advancedResult.element;
                usedSelector = advancedResult.selector;
            }
        }

        // Fill the element if found
        if (element) {
            await this.setElementValue(element, config.value, fieldName);
            return { success: true, selector: usedSelector };
        }

        return { success: false };
    }

    /**
     * Find element using CSS selectors
     * @param {Array} selectors - Array of CSS selectors
     * @returns {Object|null} - Element and selector used
     */
    findElementBySelectors(selectors) {
        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element) {
                return { element, usedSelector: selector };
            }
        }
        return null;
    }

    /**
     * Find element by context analysis
     * @param {string} fieldName - Name of the field
     * @returns {Object|null} - Element and selector used
     */
    findElementByContext(fieldName) {
        const allInputs = document.querySelectorAll('input, select, textarea');

        for (const input of allInputs) {
            const placeholder = input.placeholder?.toLowerCase() || '';
            const name = input.name?.toLowerCase() || '';
            const id = input.id?.toLowerCase() || '';

            // Get the label or surrounding text context
            const label = input.previousElementSibling?.textContent?.toLowerCase() || '';
            const parentText = input.parentElement?.textContent?.toLowerCase() || '';
            const nextText = input.nextElementSibling?.textContent?.toLowerCase() || '';

            // Check if this input matches our field
            if (this.matchesFieldContext(fieldName, { placeholder, label, parentText, input })) {
                return {
                    element: input,
                    selector: `Found by context: label="${label}" parent="${parentText.substring(0, 50)}"`
                };
            }
        }

        return null;
    }

    /**
     * Check if input matches field context
     * @param {string} fieldName - Name of the field
     * @param {Object} context - Context information
     * @returns {boolean} - Whether it matches
     */
    matchesFieldContext(fieldName, { placeholder, label, parentText, input }) {
        const contextMatches = {
            email: () => placeholder.includes('email') || input.type === 'email',
            fullName: () => placeholder.includes('full name') || label.includes('full name'),
            addressLine1: () => placeholder.includes('address line 1') || label.includes('address line 1'),
            addressLine2: () => placeholder.includes('address line 2') || label.includes('address line 2'),
            city: () => placeholder.includes('city') || label.includes('city'),
            zipCode: () => placeholder.includes('zip') || placeholder.includes('postal') || label.includes('zip'),
            stateProvince: () => placeholder.includes('state') || placeholder.includes('province') || label.includes('state') || label.includes('province'),
            country: () => {
                return input.tagName.toLowerCase() === 'select' &&
                    (label.includes('country') || parentText.includes('country') ||
                        input.querySelector('option[value*="vietnam" i]') ||
                        input.querySelector('option:contains("Vietnam")') ||
                        parentText.includes('select country'));
            },
            phoneNumber: () => placeholder.includes('phone') || input.type === 'tel' || label.includes('phone'),
            shippingCost: () => {
                return placeholder.includes('shipping cost (paid by buyer)') ||
                    placeholder.includes('shipping cost') ||
                    label.includes('shipping cost (paid by buyer)') ||
                    label.includes('shipping cost') ||
                    parentText.includes('shipping cost (paid by buyer)');
            },
            externalOrderNumber: () => {
                return placeholder.includes('external order number') ||
                    label.includes('external order number') ||
                    parentText.includes('external order number') ||
                    (input.type === 'text' && (
                        parentText.includes('external order') ||
                        label.includes('external order') ||
                        document.querySelector('label')?.textContent?.toLowerCase().includes('external order number')
                    ));
            },
            storeName: () => placeholder.includes('store name') || label.includes('store name')
        };

        return contextMatches[fieldName] ? contextMatches[fieldName]() : false;
    }

    /**
     * Advanced search for External order number field
     * @returns {Object|null} - Element and selector used
     */
    findExternalOrderField() {
        const allLabels = document.querySelectorAll('label, span, div');

        for (const labelEl of allLabels) {
            const labelText = labelEl.textContent?.toLowerCase() || '';
            if (labelText.includes('external order number')) {
                // Find the next input after this label
                let nextInput = labelEl.nextElementSibling;
                while (nextInput && nextInput.tagName?.toLowerCase() !== 'input') {
                    nextInput = nextInput.nextElementSibling;
                    // Also check children
                    if (!nextInput) {
                        nextInput = labelEl.querySelector('input');
                    }
                }

                // Also check parent's next sibling for input
                if (!nextInput) {
                    let parentNext = labelEl.parentElement?.nextElementSibling;
                    while (parentNext && !nextInput) {
                        nextInput = parentNext.querySelector('input[type="text"]');
                        parentNext = parentNext.nextElementSibling;
                    }
                }

                if (nextInput && nextInput.tagName?.toLowerCase() === 'input') {
                    console.log(`🔍 Found External order field using label scanning`);
                    return {
                        element: nextInput,
                        selector: `Found External order input after label: "${labelText.substring(0, 30)}"`
                    };
                }
            }
        }

        return null;
    }

    /**
     * Set value to element with proper event handling
     * @param {Element} element - DOM element
     * @param {string} value - Value to set
     * @param {string} fieldName - Field name for logging
     */
    async setElementValue(element, value, fieldName) {
        // Special handling for select elements (like Country dropdown)
        if (element.tagName.toLowerCase() === 'select') {
            await this.handleSelectElement(element, value, fieldName);
        } else {
            // Regular input field
            element.value = value;
        }

        // Trigger events for both input and select elements
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        element.dispatchEvent(new Event('blur', { bubbles: true }));

        // For React forms, also trigger focus and synthetic events
        element.focus();
        element.blur();
    }

    /**
     * Handle select element (dropdown) value setting
     * @param {Element} element - Select element
     * @param {string} value - Value to set
     * @param {string} fieldName - Field name
     */
    async handleSelectElement(element, value, fieldName) {
        const options = element.querySelectorAll('option');
        let optionFound = false;

        // Special handling for Vietnam country matching
        const countryVariations = ['vietnam', 'viet nam', 'việt nam', 'vn'];

        for (const option of options) {
            const optionText = option.textContent.toLowerCase().trim();
            const optionValue = option.value.toLowerCase().trim();
            const dataValue = value.toLowerCase().trim();

            // For country field, try multiple Vietnam variations
            if (fieldName === 'country') {
                const isVietnamese = countryVariations.some(variant =>
                    dataValue.includes(variant) || variant.includes(dataValue)
                );

                if (isVietnamese && countryVariations.some(variant =>
                    optionText.includes(variant) || optionValue.includes(variant)
                )) {
                    element.value = option.value;
                    option.selected = true;
                    optionFound = true;
                    console.log(`🎯 Selected Vietnam option "${option.textContent}" for ${fieldName}`);
                    break;
                }
            }

            // General matching for other selects
            if (optionText === dataValue || optionValue === dataValue ||
                optionText.includes(dataValue) || dataValue.includes(optionText)) {
                element.value = option.value;
                option.selected = true;
                optionFound = true;
                console.log(`🎯 Selected option "${option.textContent}" for ${fieldName}`);
                break;
            }
        }

        if (!optionFound) {
            console.log(`⚠️ Could not find matching option for ${fieldName} with value "${value}"`);
            console.log('Available options:', Array.from(options).map(opt => opt.textContent.trim()));

            // For country, try to select the first option that contains "Vietnam"
            if (fieldName === 'country') {
                for (const option of options) {
                    if (option.textContent.toLowerCase().includes('vietnam')) {
                        element.value = option.value;
                        option.selected = true;
                        console.log(`🎯 Found Vietnam option: "${option.textContent}"`);
                        optionFound = true;
                        break;
                    }
                }
            }
        }
    }

    /**
     * Log debug information about form elements
     */
    logDebugInfo() {
        const allInputs = document.querySelectorAll('input, select, textarea');
        console.log('🔍 All form elements found on page:', Array.from(allInputs).map(el => ({
            tag: el.tagName,
            type: el.type || 'text',
            id: el.id,
            name: el.name,
            placeholder: el.placeholder,
            class: el.className
        })));
    }
}

// Export for use in content script
window.MerchizeFormFiller = MerchizeFormFiller;
