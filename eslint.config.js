import ts from 'typescript-eslint'
export default [{files:['src/**/*.{ts,tsx}'],languageOptions:{parser:ts.parser},rules:{
 'no-dupe-keys':'error','no-unreachable':'error','no-constant-binary-expression':'error','no-self-assign':'error',
 'no-unsafe-finally':'error','no-debugger':'error','no-eval':'error','no-implied-eval':'error','no-throw-literal':'error',
 'no-fallthrough':'error','no-duplicate-case':'error','no-async-promise-executor':'error'
}}]
