# Phantom Seas

[English](./README.md) · **繁體中文**

> **即時 WebGL 海景**：一艘走在夕照與鬼火之間的幻影帆船，海況與鏡頭都可調

<p align="center">
  <img src="./docs/preview.png" alt="夕照海面上的幻影帆船，控制面板開著" width="720" />
</p>

<p align="center">
  <a href="https://reikama414.github.io/phantom-seas/">線上示範</a>
  ·
  <a href="https://github.com/ReiKama414/phantom-seas">Star</a>
  ·
  <a href="https://reikama414.vercel.app/">個人網站</a>
  ·
  <a href="#快速開始">快速開始</a>
  ·
  <a href="#license--權限">授權</a>
</p>

---

## 為什麼做

船要像真的在過海，而不是停在一張靜止的海面貼圖上。夕照與鬼火是同一段航程的兩端

---

## 亮點

- **兩種天色** — Sunset 與 Ghost 會交錯淡入天空、海面、帆與燈光
- **一艘做出來的帆船** — 船殼、索具、破帆、骷髏旗、船燈與尾跡
- **鏡頭會停住** — 預設機位、拖曳與滾輪縮放；選了機位就關掉 Auto Orbit
- **海況** — 風、浪、航速
- **畫質** — Low、Medium、High

---

## 技術棧

| 層級 | 選用 |
| --- | --- |
| UI | React 18 · TypeScript · Vite |
| 3D | Three.js · React Three Fiber · Drei · Postprocessing |
| 動態 | GSAP |
| 狀態 | Zustand |
| 除錯 | Leva，只在網址帶 `?debug` 時出現 |

---

## 快速開始

```bash
npm install
npm run dev
```

開啟終端印出的本機網址

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 開發伺服器 |
| `npm run build` | 型別檢查並產出正式建置 |
| `npm run preview` | 預覽建置結果 |

---

## 操作

| 操作 | 行為 |
| --- | --- |
| Sunset / Ghost | 整場交錯淡入 |
| Stern、Port、Starboard、Bow、Overhead | 切到該機位，並關閉 Auto Orbit |
| 拖曳畫面 | 自由環繞 |
| 滾輪 | 縮放 |
| Auto Orbit | 繞著船轉；打開時會清掉機位選取 |
| Wind、Waves、Speed | 推動帆、海面與航速，範圍 0 到 2 |
| Quality | Low、Medium 或 High |
| Hide UI，或按 `H` | 收起面板；角落按鈕可叫回 |
| 網址加上 `?debug` | 顯示 Leva 面板 |

窄螢幕時面板改成底部橫條，把帆留在畫面裡

---

## 專案結構

```
phantom-seas/
├── docs/preview.png     # 說明頁主圖
├── public/              # 網站圖示
├── src/
│   ├── scene/           # 海、船、天空、帆、鳥、粒子、鏡頭、後製
│   ├── ui/              # 控制面板
│   ├── App.tsx
│   ├── store.ts
│   ├── waves.ts
│   ├── glsl.ts
│   ├── shared.ts
│   └── main.tsx
├── LICENSE
├── README.md
└── README.zh-TW.md
```

| 路徑 | 用途 |
| --- | --- |
| `src/scene/Ocean.tsx` | 海面 |
| `src/scene/Ship.tsx` | 船殼、桅杆、旗與尾跡 |
| `src/scene/Sails.tsx` | 帆布，以及鬼火時的帆 |
| `src/scene/Sim.tsx` | 時間、色票混合、燈光 |
| `src/scene/CameraRig.tsx` | 機位、拖曳、環繞 |
| `src/ui/Panel.tsx` | 畫面上的控制 |
| `src/store.ts` | 天色、鏡頭、海況、畫質 |

---

## 第三方程式

`package.json` 裡的依賴維持各自授權，本倉庫不會把它們重新授權。船體、著色器與介面屬於本專案

---

## 連結

| | |
| --- | --- |
| 倉庫 | [phantom-seas](https://github.com/ReiKama414/phantom-seas) |
| 線上示範 | [GitHub Pages](https://reikama414.github.io/phantom-seas/) |
| 作者 | [ReiKama414](https://github.com/ReiKama414) |
| 作品集 | [個人網站](https://reikama414.vercel.app/) |
| 授權全文 | [LICENSE](./LICENSE) |

---

## License / 權限

以 [MIT License](./LICENSE) 釋出。

- [GitHub](https://github.com/ReiKama414/phantom-seas)
- [線上示範](https://reikama414.github.io/phantom-seas/)
- [個人網站](https://reikama414.vercel.app/)
- [授權全文](./LICENSE)

---

<sub>Phantom Seas · ReiKama414 · MIT</sub>
