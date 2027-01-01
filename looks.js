// Dimensions are relative to the same articulated skeleton.
export const looks = [
  {name:'ลูกแมวตาใส', head:[1.07,1.015,1], height:1.56, ear:[1,.92], eyes:[1.16,1.19], eyeY:-.005, fur:.047, tail:1, blush:.34, stripes:.95, gap:.598, step:1.24},
  {name:'โมจิแก้มกลม', head:[1.18,1.055,1.07], height:1.38, ear:[.79,.77], eyes:[.68,.75], eyeY:-.012, fur:.023, tail:1.24, blush:1, stripes:.43, gap:.646, step:1.11, mochi:true},
  {name:'ฟูเหมือนก้อนเมฆ', head:[1,.975,1], height:1.56, ear:[1.06,1.13], eyes:[1.06,1.03], eyeY:.013, fur:.136, tail:1.65, blush:.18, stripes:1, gap:.596, step:1.34, fluffy:true},
  {name:'หูพับขี้อ้อน', head:[1.14,1.08,1.06], height:1.53, ear:[1,.77], eyes:[.98,.91], eyeY:-.006, fur:.055, tail:1.14, blush:.73, stripes:.71, gap:.634, step:1.32, fold:true},
  {name:'คู่รักโบแดง', head:[1.045,1,1.03], height:1.6, ear:[.93,.91], eyes:[1.1,1.12], eyeY:.002, fur:.036, tail:1, blush:.57, stripes:.77, gap:.605, step:1.2, bows:true}
];
export const wedding = {...looks[2],name:'คู่บ่าวสาว',wedding:true,expression:'soft',blush:.69};
