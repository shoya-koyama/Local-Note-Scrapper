chrome.runtime.onInstalled.addListener(() => {
  // ID重複を避けるため、既存メニューをクリアしてから作成
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "save-to-local",
      title: "選択したテキストをサイドパネルに送る",
      contexts: ["selection"]
    });
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "save-to-local") {
    // 1. まずサイドパネルを開く（ユーザー体験の向上）
    await chrome.sidePanel.open({ tabId: tab.id });

    // 2. サイドパネルが準備できるまで少し待機してから送信（接続エラー対策）
    // ※より確実にするには、サイドパネル側から「準備完了」を送る手法がありますが、
    //   まずは簡単な catch 処理で対応します。
    setTimeout(() => {
      chrome.runtime.sendMessage({
        type: "SCRAP_TEXT",
        text: info.selectionText
      }).catch(err => {
        console.log("まだ受信の準備ができていないようです。もう一度お試しください。");
      });
    }, 500);
  }
});