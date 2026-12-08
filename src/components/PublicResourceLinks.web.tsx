import {useTheme} from '../store/useThemeStore';
import {useSettingsStore} from '../store/useSettingsStore';

export default function PublicResourceLinks(){
 const theme=useTheme();
 const easyRead=useSettingsStore(s=>s.easyRead);
 return <nav aria-label="公開閱讀資源" style={{display:'flex',flexWrap:'wrap',gap:'4px 20px',paddingTop:16,marginTop:18,borderTop:`1px solid ${theme.BORDER}`}}>
  {[['和合本聖經','/scripture/'],['365 天計畫','/reading-plan/'],['使用指南','/guides/'],['關於每日讀經','/about/']].map(([name,href])=><a key={href} href={href} style={{display:'inline-flex',alignItems:'center',minHeight:44,fontSize:easyRead?18:15,lineHeight:1.7,color:theme.SUB,textUnderlineOffset:4}}>{name}</a>)}
 </nav>;
}
