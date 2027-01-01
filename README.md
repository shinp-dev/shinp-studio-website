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
