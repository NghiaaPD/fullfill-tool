document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('fulfillForm');
    const submitBtn = document.getElementById('submitBtn');
    const saveBtn = document.getElementById('saveBtn');
    const clearBtn = document.getElementById('clearBtn');
    const statusDiv = document.getElementById('status');
    const closeBtn = document.getElementById('closeBtn');

    // Close button functionality
    if (closeBtn) {
        closeBtn.addEventListener('click', function () {
            window.close();
        });
    }

    // Load saved data (bao gồm data từ context menu)
    loadSavedData();

    // Form enhancements
    addFormEnhancements();

    // Form submit
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        handleSubmit();
    });

    // Save button
    saveBtn.addEventListener('click', function () {
        saveData();
    });

    // Clear button
    clearBtn.addEventListener('click', function () {
        clearAllData();
    });

    // Listen for messages from content script
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'openPopup') {
            // Popup đã mở rồi, chỉ cần reload data
            loadSavedData();
        }
    });

    function addFormEnhancements() {
        const inputs = form.querySelectorAll('input');

        inputs.forEach(input => {
            input.addEventListener('focus', function () {
                this.closest('.form-group').classList.add('focused');
            });

            input.addEventListener('blur', function () {
                this.closest('.form-group').classList.remove('focused');
            });

            // Visual feedback khi có data được auto-fill
            input.addEventListener('input', function () {
                if (this.value) {
                    this.style.background = 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)';
                    this.style.borderColor = '#0ea5e9';
                } else {
                    this.style.background = '#fafafa';
                    this.style.borderColor = '#e5e7eb';
                }
            });
        });
    }

    function handleSubmit() {
        const formData = getFormData();

        if (!validateForm(formData)) {
            showStatus('Please fill in all required fields!', 'error');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Opening Merchize...';

        // Store data for auto-fill
        chrome.storage.local.set({
            orderData: formData,
            shouldAutoFill: true
        }, () => {
            // Open Merchize create order page
            chrome.tabs.create({
                url: 'https://seller.merchize.com/a/orders/create-order',
                active: true
            }, (newTab) => {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Create Order';

                showStatus('✅ Opening Merchize order page...', 'success');

                // Close popup after 1 second
                setTimeout(() => {
                    window.close();
                }, 1000);
            });
        });
    }

    function saveData() {
        const formData = getFormData();
        chrome.storage.local.set({ buyerInfo: formData }, function () {
            showStatus('Information saved!', 'success');
        });
    }

    function loadSavedData() {
        chrome.storage.local.get(['buyerInfo', 'autoFilled'], function (result) {
            if (result.buyerInfo) {
                fillForm(result.buyerInfo);

                // Chỉ hiển thị thông báo nếu vừa auto-fill từ context menu
                if (result.autoFilled) {
                    showStatus('Auto-filled from selected text!', 'success');

                    // Highlight các field đã được fill
                    highlightAutoFilledFields(result.buyerInfo);

                    // Xóa flag autoFilled sau khi hiển thị
                    chrome.storage.local.remove(['autoFilled']);
                }
            }
        });
    }

    function highlightAutoFilledFields(data) {
        Object.keys(data).forEach(key => {
            const element = document.getElementById(key);
            if (element && data[key]) {
                element.style.background = 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)';
                element.style.borderColor = '#0ea5e9';
                element.style.animation = 'pulse 2s ease-in-out';
            }
        });

        // Thêm animation CSS
        const style = document.createElement('style');
        style.textContent = `
            @keyframes pulse {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.02); }
            }
        `;
        document.head.appendChild(style);
    }

    function getFormData() {
        return {
            email: document.getElementById('email').value,
            fullName: document.getElementById('fullName').value,
            addressLine1: document.getElementById('addressLine1').value,
            addressLine2: document.getElementById('addressLine2').value,
            city: document.getElementById('city').value,
            zipCode: document.getElementById('zipCode').value,
            stateProvince: document.getElementById('stateProvince').value,
            country: document.getElementById('country').value,
            phoneNumber: document.getElementById('phoneNumber').value,
            shippingCost: document.getElementById('shippingCost').value,
            externalOrderNumber: document.getElementById('externalOrderNumber').value,
            storeName: document.getElementById('storeName').value
        };
    }

    function fillForm(data) {
        Object.keys(data).forEach(key => {
            const element = document.getElementById(key);
            if (element && data[key]) {
                element.value = data[key];
                // Trigger input event để apply styling
                element.dispatchEvent(new Event('input'));
            }
        });
    }

    function validateForm(data) {
        const requiredFields = ['email', 'fullName', 'addressLine1', 'city', 'zipCode', 'stateProvince', 'country'];
        return requiredFields.every(field => data[field] && data[field].trim() !== '');
    }

    function clearForm() {
        form.reset();
        chrome.storage.local.remove(['buyerInfo']);

        // Reset styles
        const inputs = form.querySelectorAll('input');
        inputs.forEach(input => {
            input.style.background = '#fafafa';
            input.style.borderColor = '#e5e7eb';
            input.style.animation = 'none';
        });
    }

    function clearAllData() {
        // Show custom confirmation dialog
        showConfirmDialog(
            '🗑️ Clear All Data',
            'Are you sure you want to clear all data? This action cannot be undone.',
            () => {
                // Confirmed - Clear data
                performClearAction();
            },
            () => {
                // Cancelled - Do nothing
                console.log('Clear action cancelled');
            }
        );
    }

    function performClearAction() {
        // Clear form
        form.reset();

        // Clear storage
        chrome.storage.local.clear(() => {
            console.log('All storage cleared');
        });

        // Reset all input styles with animation
        const inputs = form.querySelectorAll('input');
        inputs.forEach((input, index) => {
            setTimeout(() => {
                input.style.background = '#fafafa';
                input.style.borderColor = '#e5e7eb';
                input.style.animation = 'clearAnimation 0.3s ease';
                input.value = '';
            }, index * 50); // Stagger animation
        });

        // Add clear animation CSS
        addClearAnimation();

        // Show success message
        showStatus('✨ All data cleared successfully!', 'success');
    }

    function addClearAnimation() {
        // Check if animation already exists
        if (document.getElementById('clearAnimationStyle')) return;

        const style = document.createElement('style');
        style.id = 'clearAnimationStyle';
        style.textContent = `
            @keyframes clearAnimation {
                0% { 
                    background: #fef2f2;
                    border-color: #fca5a5;
                    transform: scale(1);
                }
                50% { 
                    background: #fff7ed;
                    border-color: #fdba74;
                    transform: scale(0.98);
                }
                100% { 
                    background: #f0fdf4;
                    border-color: #86efac;
                    transform: scale(1);
                }
            }
        `;
        document.head.appendChild(style);

        // Remove animation style after use
        setTimeout(() => {
            const animationStyle = document.getElementById('clearAnimationStyle');
            if (animationStyle) {
                document.head.removeChild(animationStyle);
            }
        }, 2000);
    }

    function showStatus(message, type) {
        statusDiv.textContent = message;
        statusDiv.className = `status ${type}`;
        statusDiv.style.display = 'block';

        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 3000);
    }

    // Auto-save
    const inputs = form.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('input', debounce(function () {
            const formData = getFormData();
            chrome.storage.local.set({ buyerInfo: formData });
        }, 1000));
    });

    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func(...args), wait);
        };
    }

    // Custom Confirmation Dialog
    function showConfirmDialog(title, message, onConfirm, onCancel) {
        // Create overlay
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';

        // Create dialog
        const dialog = document.createElement('div');
        dialog.className = 'confirm-dialog';

        dialog.innerHTML = `
            <div class="confirm-header">
                <h3 class="confirm-title">${title}</h3>
            </div>
            <div class="confirm-body">
                <p class="confirm-message">${message}</p>
            </div>
            <div class="confirm-footer">
                <button class="confirm-btn confirm-cancel" id="confirmCancel">Cancel</button>
                <button class="confirm-btn confirm-ok" id="confirmOk">OK</button>
            </div>
        `;

        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        // Add styles
        addConfirmDialogStyles();

        // Add event listeners
        const cancelBtn = dialog.querySelector('#confirmCancel');
        const okBtn = dialog.querySelector('#confirmOk');

        cancelBtn.addEventListener('click', () => {
            closeConfirmDialog(overlay);
            if (onCancel) onCancel();
        });

        okBtn.addEventListener('click', () => {
            closeConfirmDialog(overlay);
            if (onConfirm) onConfirm();
        });

        // Close on overlay click
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                closeConfirmDialog(overlay);
                if (onCancel) onCancel();
            }
        });

        // Close on Escape key
        const handleEscape = (e) => {
            if (e.key === 'Escape') {
                closeConfirmDialog(overlay);
                if (onCancel) onCancel();
                document.removeEventListener('keydown', handleEscape);
            }
        };
        document.addEventListener('keydown', handleEscape);

        // Focus OK button
        setTimeout(() => okBtn.focus(), 100);
    }

    function closeConfirmDialog(overlay) {
        const dialog = overlay.querySelector('.confirm-dialog');
        dialog.style.animation = 'confirmDialogOut 0.3s ease';
        overlay.style.animation = 'confirmOverlayOut 0.3s ease';

        setTimeout(() => {
            if (overlay.parentNode) {
                document.body.removeChild(overlay);
            }
        }, 300);
    }

    function addConfirmDialogStyles() {
        // Check if styles already exist
        if (document.getElementById('confirmDialogStyles')) return;

        const style = document.createElement('style');
        style.id = 'confirmDialogStyles';
        style.textContent = `
            .confirm-overlay {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.6);
                backdrop-filter: blur(4px);
                z-index: 10000;
                display: flex;
                align-items: center;
                justify-content: center;
                animation: confirmOverlayIn 0.3s ease;
            }

            .confirm-dialog {
                background: white;
                border-radius: 16px;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                min-width: 320px;
                max-width: 90vw;
                overflow: hidden;
                animation: confirmDialogIn 0.3s ease;
                position: relative;
            }

            .confirm-dialog::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                height: 4px;
                background: linear-gradient(90deg, #ef4444, #f97316, #eab308);
            }

            .confirm-header {
                padding: 24px 24px 16px 24px;
                background: linear-gradient(135deg, #fef2f2 0%, #fff7ed 100%);
                border-bottom: 1px solid #fee2e2;
            }

            .confirm-title {
                margin: 0;
                font-size: 18px;
                font-weight: 700;
                color: #dc2626;
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .confirm-body {
                padding: 20px 24px;
                background: white;
            }

            .confirm-message {
                margin: 0;
                font-size: 14px;
                line-height: 1.6;
                color: #374151;
            }

            .confirm-footer {
                padding: 16px 24px 24px 24px;
                background: linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%);
                border-top: 1px solid #e5e7eb;
                display: flex;
                gap: 12px;
                justify-content: flex-end;
            }

            .confirm-btn {
                padding: 10px 20px;
                border: none;
                border-radius: 8px;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s ease;
                min-width: 80px;
            }

            .confirm-cancel {
                background: #f3f4f6;
                color: #6b7280;
                border: 1px solid #d1d5db;
            }

            .confirm-cancel:hover {
                background: #e5e7eb;
                border-color: #9ca3af;
                transform: translateY(-1px);
            }

            .confirm-ok {
                background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
                color: white;
                box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
            }

            .confirm-ok:hover {
                background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
                transform: translateY(-1px);
                box-shadow: 0 6px 16px rgba(239, 68, 68, 0.4);
            }

            .confirm-ok:focus,
            .confirm-cancel:focus {
                outline: none;
                box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.3);
            }

            @keyframes confirmOverlayIn {
                from {
                    opacity: 0;
                }
                to {
                    opacity: 1;
                }
            }

            @keyframes confirmOverlayOut {
                from {
                    opacity: 1;
                }
                to {
                    opacity: 0;
                }
            }

            @keyframes confirmDialogIn {
                from {
                    opacity: 0;
                    transform: scale(0.9) translateY(-10px);
                }
                to {
                    opacity: 1;
                    transform: scale(1) translateY(0);
                }
            }

            @keyframes confirmDialogOut {
                from {
                    opacity: 1;
                    transform: scale(1) translateY(0);
                }
                to {
                    opacity: 0;
                    transform: scale(0.9) translateY(-10px);
                }
            }
        `;

        document.head.appendChild(style);
    }
});