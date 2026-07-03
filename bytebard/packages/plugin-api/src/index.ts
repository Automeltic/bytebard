import { z } from 'zod';

export const LanguageType = z.enum(['javascript', 'typescript', 'python']);
export type LanguageType = z.infer<typeof LanguageType>;

export const SnippetSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  code: z.string(),
  language: LanguageType,
  filePath: z.string(),
  startLine: z.number(),
  endLine: z.number(),
  dependencies: z.array(z.string()).default([]),
  context: z.string().optional(),
  hash: z.string(),
  createdAt: z.string().datetime().optional(),
});
export type Snippet = z.infer<typeof SnippetSchema>;

export const FileSchema = z.object({
  id: z.string(),
  relativePath: z.string(),
  contentHash: z.string(),
  lastModified: z.string().datetime(),
  snippets: z.array(z.string()).default([]),
});
export type File = z.infer<typeof FileSchema>;

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  rootPath: z.string(),
  createdAt: z.string().datetime(),
});
export type Project = z.infer<typeof ProjectSchema>;

export const PluginConfigSchema = z.object({
  name: z.string(),
  version: z.string(),
  enabled: z.boolean().default(true),
  options: z.record(z.unknown()).default({}),
});
export type PluginConfig = z.infer<typeof PluginConfigSchema>;

export const BytebardConfigSchema = z.object({
  projectName: z.string().optional(),
  entryPoint: z.string().optional(),
  include: z.array(z.string()).default(['**/*.{js,ts,jsx,tsx,py}']),
  exclude: z.array(z.string()).default(['node_modules', 'dist', '.git', '*.test.{js,ts}']),
  languages: z.array(LanguageType).default(['javascript']),
  plugins: z.array(PluginConfigSchema).default([]),
  outputDir: z.string().default('dist'),
  theme: z.enum(['light', 'dark', 'auto']).default('auto'),
  siteTitle: z.string().default('ByteBard Documentation'),
  siteDescription: z.string().optional(),
  customCss: z.string().optional(),
  customJs: z.string().optional(),
});
export type BytebardConfig = z.infer<typeof BytebardConfigSchema>;

export interface Parser {
  name: string;
  language: LanguageType;
  parse(content: string, filePath: string): Promise<ParseResult[]>;
}

export interface ParseResult {
  title: string;
  description?: string;
  code: string;
  startLine: number;
  endLine: number;
  dependencies: string[];
  context: string;
}

export interface Renderer {
  name: string;
  render(snippet: Snippet, options?: RenderOptions): string;
}

export interface RenderOptions {
  theme?: 'light' | 'dark';
  syntaxHighlighting?: boolean;
  lineNumbers?: boolean;
}

export interface Executor {
  language: LanguageType;
  execute(code: string, context?: ExecutionContext): Promise<ExecutionResult>;
  executeAsync?(code: string, context?: ExecutionContext): Promise<ExecutionResult>;
}

export interface ExecutionContext {
  dependencies?: Record<string, unknown>;
  timeout?: number;
}

export interface ExecutionResult {
  output: string;
  error: string | null;
  executionTimeMs: number;
}

export interface Transformer {
  name: string;
  transform(snippets: Snippet[], config: BytebardConfig): Promise<Snippet[]>;
}

export interface Plugin {
  name: string;
  version: string;
  parsers?: Parser[];
  renderers?: Renderer[];
  executors?: Executor[];
  transformers?: Transformer[];
  initialize?(config: PluginConfig['options']): Promise<void>;
  cleanup?(): Promise<void>;
}

export interface PluginLoader {
  load(pluginPath: string, options?: Record<string, unknown>): Promise<Plugin>;
  unload(pluginName: string): Promise<void>;
}

export interface BuildContext {
  config: BytebardConfig;
  project: Project;
  files: File[];
  snippets: Snippet[];
  outputDir: string;
}

export interface Builder {
  build(context: BuildContext): Promise<BuildResult>;
}

export interface BuildResult {
  success: boolean;
  outputPath: string;
  snippetCount: number;
  durationMs: number;
  errors: BuildError[];
  warnings: BuildWarning[];
}

export interface BuildError {
  code: string;
  message: string;
  file?: string;
  line?: number;
}

export interface BuildWarning {
  code: string;
  message: string;
  file?: string;
}

export interface SearchIndex {
  add(snippet: Snippet): void;
  remove(snippetId: string): void;
  search(query: string, filters?: SearchFilters): Snippet[];
  rebuild(): void;
}

export interface SearchFilters {
  language?: LanguageType;
  filePath?: string;
  tags?: string[];
}

export const createPluginSchema = z.function().args(
  z.object({
    config: PluginConfigSchema,
    registerParser: z.function().args(ParserSchema).returns(z.void()),
    registerRenderer: z.function().args(RendererSchema).returns(z.void()),
    registerExecutor: z.function().args(ExecutorSchema).returns(z.void()),
    registerTransformer: z.function().args(TransformerSchema).returns(z.void()),
  })
).returns(z.promise(z.object({
  name: z.string(),
  version: z.string(),
})));

const ParserSchema = z.object({
  name: z.string(),
  language: LanguageType,
  parse: z.function().args(z.string(), z.string()).returns(z.promise(z.array(z.object({
    title: z.string(),
    description: z.string().optional(),
    code: z.string(),
    startLine: z.number(),
    endLine: z.number(),
    dependencies: z.array(z.string()),
    context: z.string(),
  })))),
});

const RendererSchema = z.object({
  name: z.string(),
  render: z.function().args(SnippetSchema, z.object({ theme: z.enum(['light', 'dark']).optional(), syntaxHighlighting: z.boolean().optional(), lineNumbers: z.boolean().optional() }).optional()).returns(z.string()),
});

const ExecutorSchema = z.object({
  language: LanguageType,
  execute: z.function().args(z.string(), z.object({ dependencies: z.record(z.unknown()).optional(), timeout: z.number().optional() }).optional()).returns(z.promise(z.object({ output: z.string(), error: z.string().nullable(), executionTimeMs: z.number() }))),
});

const TransformerSchema = z.object({
  name: z.string(),
  transform: z.function().args(z.array(SnippetSchema), BytebardConfigSchema).returns(z.promise(z.array(SnippetSchema))),
});
