# 魔法ライダー ARCANA

指輪を選び、変身と必殺魔法を楽しむブラウザアプリです。Three.js を同梱しています。

## 起動

プロジェクト直下で `python -m http.server 8000 --directory dist` を実行し、同じPCのブラウザで http://localhost:8000 を開きます。ビルドは不要です。

## Quest MR

dist の中身を HTTPS で配信し、Quest のブラウザから開きます。ハンドトラッキングを有効にして、MR設定で手、指、ベルト位置を選びます。胸の前で指を伸ばし、仮想の指輪を腰の宝石にかざします。変身後は手を離し、前に出して魔法を発動します。腰位置は頭の位置からの推定です。Quest 実機での検証は未完了です。

## 確認

`node test.mjs` でジェスチャーの判定をテストできます。QRコードから[GitHub Pages の公開版](https://hublab055-crypto.github.io/kamoku-world-monitor/arcana-rider/dist/)をログインなしで開けます。配信先を変更する際は dist/arcana-qr.png と dist/game.js の案内を更新してください。

Three.js のライセンスは dist/three-LICENSE.txt にあります。
