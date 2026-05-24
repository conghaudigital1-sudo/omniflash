export interface CompilationRequest {
  characterInput: string;
  characterImage?: string;
  masterEnv: string;
  staticProp: string;
  voiceProfile: string;
  script: string;
}

export interface CompilationResponse {
  result?: string;
  error?: string;
}
