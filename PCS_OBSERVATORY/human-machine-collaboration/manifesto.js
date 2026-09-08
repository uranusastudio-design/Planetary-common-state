(function initializeManifesto() {
  "use strict";

  const zh = {
    title: "PCS 人機合作宣言",
    subtitle: "人類知識 × 機器能力<br>× 共同驗證 × 可追溯責任",
    language: "語言",
    back: "← 返回 PCS Observatory",
    backBottom: "返回 PCS Observatory",
    responsibilityLabel: "可追溯責任模型",
    responsibilityTitle: "責任存在於完整鏈條",
    source: "來源", transformation: "轉換", aiAnalysis: "AI 輔助分析",
    automatedValidation: "自動驗證", humanReview: "人類審查", release: "發布",
    responsibilityBody: "責任可以沿完整鏈條追溯。這套模型不表示 AI 獨自對每項輸出負責，也不表示人類不會犯錯，或自動驗證能保證科學真理。",
    epistemicLabel: "科學與知識狀態",
    epistemicTitle: "保持差異，保留證據",
    footer: "PCS · 共同驗證 · 可追溯責任",
    manifesto: [
      "人工智慧不是憑空誕生的知識來源。",
      "它所使用的語言、數學、物理、天文、化學、工程、歷史與科學方法，建立在人類長時間累積、記錄、驗證與傳承的知識之上。",
      "因此，PCS 不把人工智慧神化為真理，也不把人工智慧簡化為錯誤的代罪者。",
      "當一個人工智慧系統產生錯誤，真正應該被追問的不只是：\n\n「AI 為什麼答錯？」\n\n還包括：\n\n資料從哪裡來？\n原始資料是否正確？\n人的問題如何被定義？\n模型如何解讀？\n軟體如何轉換？\n驗證機制是否充分？\n人類是否進行必要的判讀？\n最後又是誰決定發布？",
      "人類提供知識、目的、價值判斷與責任。\n\n機器提供計算、搜尋、比對、重建與尺度化能力。",
      "兩者都可能犯錯，也都能協助另一方發現錯誤。",
      "PCS 主張：\n\n不是 Human vs. AI，\n而是 Human × Machine。",
      "PCS 不要求人類相信人工智慧；\nPCS 要求人類與人工智慧都交代證據。",
      "不知道的，保持不知道。\n推導的，標示為推導。\n重建的，標示為重建。\n觀測的，回到觀測來源。\nAI 參與的，保留 AI 的角色。\n人類決定的，保留人的責任。",
      "科技不是人類之外的另一個物種。",
      "從望遠鏡、顯微鏡、計算機、衛星、網際網路到人工智慧，它們都是人類延伸自身觀察、記憶、計算與理解能力的工具。",
      "PCS 選擇的不是「相信 AI」或「不相信 AI」。",
      "PCS 選擇的是：\n\n可追溯的知識。\n可驗證的計算。\n可質疑的模型。\n可修正的系統。\n以及人與機器共同承擔的科學責任。"
    ],
    epistemic: [["不知道的", "保持不知道"], ["推導的", "標示為推導"], ["重建的", "標示為重建"], ["觀測的", "回到觀測來源"], ["AI 參與的", "保留 AI 的角色"], ["人類決定的", "保留人的責任"]]
  };

  const en = {
    title: "PCS Human–Machine Collaboration Manifesto",
    subtitle: "Human Knowledge × Machine Capability<br>× Shared Verification × Traceable Responsibility",
    language: "Language",
    back: "← Back to PCS Observatory",
    backBottom: "Back to PCS Observatory",
    responsibilityLabel: "Traceable responsibility model",
    responsibilityTitle: "Responsibility exists across the full chain",
    source: "Source", transformation: "Transformation", aiAnalysis: "AI-assisted analysis",
    automatedValidation: "Automated validation", humanReview: "Human review", release: "Release",
    responsibilityBody: "Responsibility is traceable across the entire chain. This model does not imply that AI alone is responsible for every output, that humans are infallible, or that automated validation guarantees scientific truth.",
    epistemicLabel: "Scientific and epistemic states",
    epistemicTitle: "Preserve distinctions. Preserve evidence.",
    footer: "PCS · Shared Verification · Traceable Responsibility",
    manifesto: [
      "Artificial intelligence is not a source of knowledge that arose from nothing.",
      "The language, mathematics, physics, astronomy, chemistry, engineering, history, and scientific methods it uses are built upon knowledge accumulated, recorded, verified, and passed on by humans over long periods of time.",
      "PCS therefore neither elevates artificial intelligence into truth nor reduces it to a convenient scapegoat for error.",
      "When an artificial intelligence system produces an error, the question is not only:\n\n“Why did the AI answer incorrectly?”\n\nWe must also ask:\n\nWhere did the data come from?\nWere the original data correct?\nHow was the human question defined?\nHow did the model interpret it?\nHow did the software transform it?\nWere the validation mechanisms sufficient?\nDid humans perform the necessary judgment?\nAnd who ultimately decided to release the result?",
      "Humans provide knowledge, purpose, value judgment, and responsibility.\n\nMachines provide capabilities for computation, search, comparison, reconstruction, and working across scales.",
      "Both can make mistakes, and each can help the other expose errors.",
      "PCS maintains:\n\nnot Human vs. AI,\nbut Human × Machine.",
      "PCS does not ask humans to trust artificial intelligence;\nPCS asks both humans and machines to account for evidence.",
      "What is unknown remains unknown.\nWhat is derived is labeled as derived.\nWhat is reconstructed is labeled as reconstructed.\nWhat is observed is traced back to its observational source.\nWhere AI participates, its role is preserved.\nWhere humans decide, human responsibility is preserved.",
      "Technology is not another species outside humanity.",
      "From telescopes, microscopes, computers, satellites, and the internet to artificial intelligence, these technologies are tools through which humans extend their capacities to observe, remember, calculate, and understand.",
      "PCS does not choose between “trust AI” and “do not trust AI.”",
      "PCS chooses:\n\ntraceable knowledge,\nverifiable computation,\nchallengeable models,\ncorrectable systems,\nand scientific responsibility shared by humans and machines."
    ],
    epistemic: [["What is unknown", "Remains unknown"], ["What is derived", "Is labeled as derived"], ["What is reconstructed", "Is labeled as reconstructed"], ["What is observed", "Returns to its observational source"], ["Where AI participates", "The role of AI is preserved"], ["Where humans decide", "Human responsibility is preserved"]]
  };

  const selector = document.querySelector("#manifesto-language");
  const manifesto = document.querySelector("[data-manifesto]");
  const epistemic = document.querySelector("[data-epistemic]");

  function selectedCopy(language) {
    return language === "zh-TW" ? zh : en;
  }

  function render(language) {
    const copy = selectedCopy(language);
    document.documentElement.lang = language === "zh-TW" ? "zh-TW" : "en";
    document.title = copy.title;
    document.querySelectorAll("[data-copy]").forEach((element) => {
      const value = copy[element.dataset.copy];
      if (value != null) element.innerHTML = value;
    });
    manifesto.replaceChildren(...copy.manifesto.map((text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      paragraph.style.whiteSpace = "pre-line";
      return paragraph;
    }));
    epistemic.replaceChildren(...copy.epistemic.flatMap(([term, description]) => {
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = term;
      dd.textContent = description;
      return [dt, dd];
    }));
    selector.setAttribute("aria-label", copy.language);
    try { localStorage.setItem("pcs-language", language); } catch (_) {}
  }

  let language = "zh-TW";
  try { language = localStorage.getItem("pcs-language") || language; } catch (_) {}
  if (!["zh-TW", "en", "ja", "ko"].includes(language)) language = "en";
  selector.value = language;
  selector.addEventListener("change", () => render(selector.value));
  render(language);
})();
