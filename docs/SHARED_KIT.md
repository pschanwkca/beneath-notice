# 可以拎嚟用嘅嘢（來自《視界之外》）

> 做法、檔案同示範都喺另一個 repo：
> - 示範（可以即刻玩）：https://pschanwkca.github.io/beyond-the-horizon/kit/
> - 說明：https://github.com/pschanwkca/beyond-the-horizon/tree/main/kit
>
> 呢份只係指引，冇改過呢隻遊戲任何嘢。要用邊樣，就將嗰幾個檔案抄入嚟。

## 啱呢隻遊戲用嘅

1. **大人行路**（`kit/human.js`）：而家 `src/e35_human.js` 嘅步法係計出嚟嘅。呢個係真人錄低嘅企、講嘢、慢行、行、跑、起身，自動套入 Mixamo、Unreal 人形或者自己改名嘅骨架。陳伯、老師、執玩具嗰啲人一放大咗睇，差別最明顯。
2. **屋外同街**（`kit/street.js`）：真實舊樓、街燈、垃圾桶、枱凳、路障、花盆。5 cm 高嘅角色企喺旁邊，啲細節頂得住近鏡。陳伯屋、對面行人路、公園外面都用得。
3. **天色**（`kit/sky.js`）：由天未光到正午，太陽色、環境光、霧色一齊計。後園同街道用。
4. **地面**（`kit/ground.js`）：碎石、泥、鵝卵石嘅真高度，縮細咗就係 5 cm 角色眼中嘅大石地。
5. **聲**（`kit/sound.js`）：腳步、呼吸、風、雨、金屬。

## UE5 版

唔使搬網頁版。直接攞原版：樓同街道用 Amazon Lumberyard Bistro（NVIDIA ORCA，CC BY 4.0，有 FBX），動作用 Epic 嘅 Game Animation Sample。

## 要記住

- 呢隻遊戲係用 `build.sh` 將 `src/` 併埋一個檔，唔係 ES module。要用工具包，喺 `build.sh` 之外用 `import()` 載入，或者將要用嗰段改寫入 `src/`。
- 用咗街道嘅嘢要鳴謝：Amazon Lumberyard Bistro, Open Research Content Archive (ORCA), CC BY 4.0。
