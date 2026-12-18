/** A-9: the stored text of an artefact's section version, which a replayed verdict does not carry. */
export interface ArtefactContent {
  read(artefactId: string, ref: string, versionNo: number, o: { signal: AbortSignal }): Promise<string>
}
