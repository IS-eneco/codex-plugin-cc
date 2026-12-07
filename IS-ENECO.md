# IS-eneco modifications

This repository is a fork of [openai/codex-plugin-cc](https://github.com/openai/codex-plugin-cc), licensed under Apache-2.0 (see `LICENSE` and `NOTICE`). The fork is pinned to upstream v1.0.6 (`db52e28f4d9ded852ab3942cea316258ae4ef346`) and reduced for the read-only trial defined in IS-eneco ADR-077 (stage 1).

本リポジトリは openai/codex-plugin-cc のフォークであり、Apache-2.0 に従う。上流 v1.0.6（`db52e28f`）に固定し、ADR-077 の段階1（読取専用レビューの試用）向けに機能を削った。

## 変更点（段階1の配布版 `1.0.6-iseneco.1`）

1. 実装を委譲する rescue（`agents/codex-rescue.md`・`commands/rescue.md`）と、関連するスキル（`skills/codex-cli-runtime`・`skills/gpt-5-4-prompting`）を削除した。上流の rescue は既定で書込み可（`--write`）であり、Claude からの自発的な委譲を促す記述がある。
2. Claude のセッション記録を Codex へ渡す `commands/transfer.md` を削除し、SessionStart フックがセッション記録のパスを環境に書き出す処理を止めた（`scripts/session-lifecycle-hook.mjs`）。
3. 停止時のレビューゲート（Stop フック）を `hooks/hooks.json` から外した。
4. marketplace 名を `is-eneco-codex`、版を `1.0.6-iseneco.1` とした（`.claude-plugin/marketplace.json`・`plugins/codex/.claude-plugin/plugin.json`）。
5. 上記に合わせてテスト（`tests/commands.test.mjs`・`tests/runtime.test.mjs`）を改めた。

`scripts/codex-companion.mjs` の `task`・`transfer` サブコマンドはコードに残っている（上流のテストとの整合のため）。段階1では、Claude Code の個人設定の permissions で `Bash(node *codex-companion.mjs task*)` と `Bash(node *codex-companion.mjs transfer*)` を deny にして使う。

## 上流の取り込み

上流の更新は四半期ごとに差分を審査して取り込む（ADR-077 D2）。
