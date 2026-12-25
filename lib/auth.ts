import { requireIdentity, type VerifiedIdentity } from "../cursor/identity";

export type Owner = {
  identity: VerifiedIdentity;
  ownerKey: string;
};

export async function requireOwner(request: Request): Promise<Owner | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  return {
    identity,
    ownerKey: `${identity.stage}:${identity.sub}`,
  };
}
