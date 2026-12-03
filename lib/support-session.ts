/** A same-subject Master/Sub or agency transition must also clear browser-held answers. */
export function supportAuthorityKey(identity:string,partner:any){
 return JSON.stringify([identity,partner?.kind??'',!!partner?.canBook,partner?.account?.id??'',partner?.account?.role??'',partner?.account?.status??'',partner?.agency?.id??'',partner?.agency?.status??'',partner?.agency?.revision??0]);
}
