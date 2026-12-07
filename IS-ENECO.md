# IS-eneco modifications

This repository is a fork of [openai/codex-plugin-cc](https://github.com/openai/codex-plugin-cc), licensed under Apache-2.0 (see `LICENSE` and `NOTICE`). The fork is pinned to upstream v1.0.6 (`db52e28f4d9ded852ab3942cea316258ae4ef346`) and reduced for the read-only trial defined in IS-eneco ADR-077 (stage 1).

本リポジトリは openai/codex-plugin-cc のフォークであり、Apache-2.0 に従う。上流 v1.0.6（`db52e28f`）に固定し、ADR-077 の段階1（読取専用レビューの試用）向けに機能を削った。

## 変更点（段階1の配布版 `1.0.6-iseneco.1`）

1. 実装を委譲する rescue（`agents/codex-rescue.md`・`commands/rescue.md`）と、関連するスキル（`skills/codex-cli-runtime`・`skills/gpt-5-4-prompting`）を削除した。上流の rescue は既定で書込み可（`--write`）であり、Claude からの自発的な委譲を促す記述がある。
2. Claude のセッション記録を Codex へ渡す `commands/transfer.md` を削除し、SessionStart フックがセッション記録のパスを環境に書き出す処理を止めた（`scripts/session-lifecycle-hook.mjs`）。
3. 停止時のレビューゲートを外した。`hooks/hooks.json` の Stop フックを削除し、`/codex:setup --enable-review-gate`・`--disable-review-gate` は受け付けずエラーを返すようにした（受け付けたまま発火しない状態を避けるため）。`scripts/stop-review-gate-hook.mjs` と `prompts/stop-review-gate.md` はファイルとして残るが、配布するフック設定（`hooks.json`）からは呼ばれない（テストでは、ゲートが無効なときの挙動を確かめるために実行する）。README の該当節も書き換えた。
4. marketplace 名を `is-eneco-codex`、版を `1.0.6-iseneco.1` とした（`.claude-plugin/marketplace.json`・`plugins/codex/.claude-plugin/plugin.json`）。
5. 上記に合わせてテストを改めた（`tests/commands.test.mjs`・`tests/runtime.test.mjs`）。削除した入口が戻らないことと、README が上流の案内に戻らないことを検証する試験を加え、レビューゲートを有効にして動きを見る4件の試験は、ゲートとともに削除した。
6. 版を4ファイル（`package.json`・`package-lock.json`・`plugins/codex/.claude-plugin/plugin.json`・`.claude-plugin/marketplace.json`）で `1.0.6-iseneco.1` に揃えた（`npm run check-version` は CI に含まれないため、版を変えるときは4ファイル同時に更新する）。

`scripts/codex-companion.mjs` の `task`（委譲）・`transfer` の実装はコードに残るが、`main` の分岐で遮断し、実行するとエラーを返す（実測: `node .../codex-companion.mjs task "..."` がエラー終了する）。遮断を外せるのは環境変数 `CODEX_COMPANION_ISENECO_ALLOW_DELEGATION=1` を明示した場合だけで、これは上流のテストが実装を検証するために使う。`printUsage` の案内からも両者を外した。

遮断は3層にする。(1) 利用者向けの入口（rescue・transfer コマンドとスキル）の削除、(2) 上記のコードでの遮断、(3) Claude Code の個人設定の permissions での deny。

permissions のパターンは、実際の呼出文字列がパスを引用符で囲む形（`node "${CLAUDE_PLUGIN_ROOT}/scripts/codex-companion.mjs" task ...`）であるため、`Bash(node *codex-companion.mjs* task*)` のように引用符をまたげる形にする。deny が実際に効くかは R1 の PC で確認する（未検証）。

段階1の前提となる設定（permissions・Codex 側の設定）の正本は、`IS-eneco/claude-workspace` の ADR-077 と段階1の実施 PR にある。

## 上流の取り込み

上流の更新は四半期ごとに差分を審査して取り込む（ADR-077 D2）。
