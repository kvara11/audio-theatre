/** ხმა, რომელიც პერსონაჟს ყველა სცენაში უცვლელად მიჰყვება */
export interface VoiceProfile { voiceId: string; provider: string; model: string }
export interface Character { id: string; name: string; voice: Readonly<VoiceProfile> }
