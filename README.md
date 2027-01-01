# Shinp Studio

Shinp Studio の静的ブランドサイトです。HTML/CSS/JavaScript と Node.js の小さなビルドスクリプトで構成しています。

## Local development

```sh
npm run dev
```

## Validation and build

```sh
npm run check
npm run build
```

`npm run build` は公開対象を `dist/` に一度だけ生成し、公開ファイルの SHA-256 manifest と `provenance/provenance.json` を同じ成果物へ書き出します。

### スマートフォン更新期限・メーカー別静的一覧

検索ページと同じ公開CSVから、ビルド時にメーカー別一覧と全ブランドの目次を生成する。各機種の期限・目安、型番、更新状況、根拠・出典をHTMLの本文に保持する。生成したページをサイトマップと公開manifestに含める。検索用JavaScriptは従来どおり維持する。データ更新時はCSVを正本として検品し、ブランド増減には明示的なslug対応を追加する。開発サーバーで生成ページを閲覧するには先にビルドする。クロールやAI回答での引用・流入を保証するものではない。

### 漫画の再開ガイド・情報漏洩チェックシート

既存漫画検索ページの作品別セクションを唯一の正本として、ビルド時に4作品別の静的ページを生成する。検索ページの入力体験と既存アンカーは維持し、作品別URLには同じ巻・話数・場面・出典と動画リンクを載せる。対象作品、調査日、収録範囲を変更した場合は生成モジュールの説明も更新する。情報漏洩チェックシートの公開済みPDFと同じ項目を、HTML本文でも読めるように提供する。PDFを更新するときは本文も同時に照合する。いずれもサイトマップと公開manifestの対象はビルド時に検証する。

## GitHub Actions / Cloudflare Pages

Pull request では `check` と `build` だけを実行し、本番用 Secret、リリース時刻、デプロイ処理にはアクセスしません。

`main` への push では次の順に処理します。

1. check と build を一度だけ実行
2. `dist/` を GitHub Actions artifact として保存
3. deploy job で同じ artifact を取得し、manifest を検証
4. 取得した `dist/` に GitHub Artifact Attestation を発行
5. 再ビルドせず Cloudflare Pages の `shinp-studio` プロジェクトへデプロイ
6. `https://shinp-studio.com` の provenance が対象 commit と一致することを確認

必要な GitHub Actions Secrets:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`（対象アカウント限定、Cloudflare Pages: Edit）

同時に複数の `main` push が走った場合は、古い実行をキャンセルして最新 commit のデプロイを優先します。artifact の保持期間は 30 日です。

## Provenance timestamp

`releaseStartedAt` は本番リリース用 artifact の準備を開始した UTC 時刻です。デプロイ完了時刻を artifact 内へ後書きすると Attestation の対象が変わるため、`publishedAt` は意図的に `null` のままにしています。実際のデプロイ完了時刻は GitHub Actions の production environment 履歴と Cloudflare Pages の deployment 履歴で確認します。

### 玉嵐・週間ランキング
`/games/tama-storm/` のプレイ用盤面は、動画制作時のアーカイブ（`TAMA_STORM_January_source_QA.zip`）の `game_batch.py` から5週分の初期配置を正確に書き出している。物理パラメータと球・壁・金の衝突処理をJavaScriptへ移植。動画では自動操作、サイトは手動操作、乱数系列はブラウザ版で固定。ゲームごとに配置編集はできない。日本時間月曜0時に同条件の週間ステージが切り替わる。1月の既存動画の盤面を各週で選択。今後の動画作成時は同じステージ定義に合わせる。
通常100点、金500点、全消し5,000点と最大30,000点の時間ボーナス。最終得点をサーバーで範囲・形式・計算照合するが、フルリプレイ検証は未導入でプレイの真正性を保証しない。Turnstileの一回限りのトークン検証と最低限の入力制限のみ。広告なし。公開上位10名のみ保持。端末IDごとに最高記録を上書き。週切り替え時に上位3名を動画用スナップショット化し掲載同意のない名前は匿名。動画掲載前に目視確認する。個人名・連絡先を入力しないよう明示。時刻・点数・ニックネーム・匿名端末ID・動画掲載同意のみ保存し、IPアドレスは保存しない。

バックエンドは別Worker `leaderboard/`。SQLite Durable Objectを使用。公式サイトの静的Pagesビルドに秘密や認証トークンを含めない。CloudflareでTurnstileウィジェット（shinp-studio.com、Managed、無料）を用意し、Workerの `TURNSTILE_SECRET_KEY` と `TURNSTILE_SITE_KEY`、任意の `ADMIN_TOKEN` をsecretとして設定。検証済みHTTPS Worker URLのみ `games/tama-storm/config.mjs` に設定する。APIは `GET /ranking`、`POST /submit`。管理者専用 `POST /moderate` は ADMIN_TOKEN のBearer認証と週・ニックネーム・得点が一致する単独記録のみ削除。複数一致・未承認は削除しない。実運用での削除は事前確認する。開発時はテスト用ウィジェットキーまたは専用テスト環境を使い、本番ランキングを架空の得点で汚さない。

`npm run check` を実行すると公式サイトの既存テストに加え動画由来盤面、衝突の再現性、得点制約、上位10件上書き、掲載同意、週境界のテストを実行する。
