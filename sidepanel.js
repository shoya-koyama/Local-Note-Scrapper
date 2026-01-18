let directoryHandle = null;

// フォルダ選択の例外処理
document.getElementById('select-folder').addEventListener('click', async () => {
  try {
    directoryHandle = await window.showDirectoryPicker();
    document.getElementById('folder-name').innerText = `保存先: ${directoryHandle.name}`;
  } catch (err) {
    if (err.name === 'AbortError') {
      // ユーザーがキャンセルしただけなのでエラーとして扱わない
      return;
    }
    console.error("フォルダ選択エラー:", err);
  }
});

// メッセージ受信
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "SCRAP_TEXT") {
    const input = document.getElementById('note-input');
    // 既存のテキストがある場合は改行して追加
    input.value = input.value ? `${input.value}\n---\n${message.text}` : message.text;
    
    // 受信成功を background に伝える（エラー抑制）
    sendResponse({ status: "success" });
  }
});

// 保存ボタンのロジック（ここも try-catch を推奨）
document.getElementById('save-btn').addEventListener('click', async () => {
  const statusEl = document.getElementById('status');
  
  // 1. フォルダが選択されているかチェック
  if (!directoryHandle) {
    alert("【エラー】先に「保存先フォルダを選択」ボタンを押して、フォルダを選んでください。");
    return;
  }

  const text = document.getElementById('note-input').value;
  if (!text) {
    alert("保存するテキストがありません。");
    return;
  }

  // ファイル名を作成（例: note_2024-05-20.md）
  const filename = `note_${new Date().getTime()}.md`;

  try {
    statusEl.innerText = "保存中...";

    // 2. ファイルを作成
    const fileHandle = await directoryHandle.getFileHandle(filename, { create: true });
    
    // 3. 書き込み権限があるか最終確認（ブラウザが許可ダイアログを出す場合があります）
    const writable = await fileHandle.createWritable();
    
    // 4. データを書き込む
    await writable.write("- " + text);
    
    // 5. ファイルを閉じる（ここで実際に保存が確定します）
    await writable.close();
    
    statusEl.style.color = "green";
    statusEl.innerText = `✅ 保存成功: ${filename}`;
    console.log("File saved successfully:", filename);

  } catch (err) {
    console.error("Save Error:", err);
    statusEl.style.color = "red";
    statusEl.innerText = `❌ 失敗: ${err.message}`;

    if (err.name === 'NotAllowedError') {
      alert("フォルダへの書き込み許可が得られませんでした。もう一度フォルダを選択し直してください。");
    }
  }
});