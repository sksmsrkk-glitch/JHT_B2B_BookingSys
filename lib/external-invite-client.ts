export type ExternalInviteSecret={kind:'SUPPORT'|'SUPPLIER';id:string;token:string};
export function parseExternalInvitation(hash:string):ExternalInviteSecret|null{
 const value=new URLSearchParams(hash.replace(/^#/,'' )).get('invite')||'',match=/^(SUPPORT|SUPPLIER)\.([A-Za-z0-9_-]{1,80})\.([a-f0-9]{64})$/.exec(value);
 return match?{kind:match[1] as ExternalInviteSecret['kind'],id:match[2],token:match[3]}:null;
}
export class ExternalInviteIdentity{
 private owner:string|null=null;
 private generation=0;
 constructor(public secret:ExternalInviteSecret|null){}
 observe(subject:string|null){if(this.owner&&subject!==this.owner){this.secret=null;this.generation++;}if(subject&&!this.owner)this.owner=subject;return this.generation;}
 current(subject:string,epoch:number){return this.owner===subject&&this.generation===epoch&&!!this.secret;}
 clear(){this.secret=null;this.generation++;}
}
