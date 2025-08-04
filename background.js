chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: "fillBuyerInfo",
        title: "📋 Fill Buyer Information",
        contexts: ["selection"]
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "fillBuyerInfo" && info.selectionText) {
        chrome.tabs.sendMessage(tab.id, {
            action: "parseAndFillText",
            selectedText: info.selectionText
        }, (response) => {
            // Sau khi parse xong, mở popup
            chrome.action.openPopup();
        });
    }
});

chrome.runtime.onInstalled.addListener(function () {
    console.log("Extension đã được cài đặt!");
});

chrome.action.onClicked.addListener(function (tab) {
    chrome.tabs.sendMessage(tab.id, { action: "showAlert" });
});