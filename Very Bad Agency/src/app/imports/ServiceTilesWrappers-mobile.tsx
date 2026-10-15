import svgPaths from "./svg-qjmmz3ikya";
import imgServiceThumbnail from "figma:asset/9ac8d01abacd0d27ef0ad09f72dedd737d98a16c.png";
import imgServiceThumbnail1 from "figma:asset/5520c59de3f00490b45ea571ee3acc3ecc3d7b82.png";
import imgServiceThumbnail2 from "figma:asset/711e61d44e932338af167edd8c4d9669879ab4ef.png";
import imgServiceThumbnail3 from "figma:asset/6da430dea984a42ede088875db2546d16abbd382.png";
import imgServiceThumbnail4 from "figma:asset/439ecb328a3636037df4782a4a9b6d221e76fc89.png";

function HeaderAndSubheader() {
  return (
    <div className="content-stretch flex flex-col font-light items-start justify-center relative shrink-0 text-nowrap text-white w-full" data-name="Header and subheader">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[20px] md:text-[24px]">
        <p className="leading-[28px] md:leading-[32px] text-nowrap">UXstassy</p>
      </div>
      <div className="flex flex-col font-['Inconsolata:Light',sans-serif] justify-center relative shrink-0 text-[14px] md:text-[16px]" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[24px] md:leading-[32px] text-nowrap">[UX/UI Design]</p>
      </div>
    </div>
  );
}

function HeaderAndDescriptionWrapper() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full" data-name="Header and description wrapper">
      <HeaderAndSubheader />
      <div className="flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal justify-center leading-[1.2] relative shrink-0 text-[#6a7282] text-[14px] md:text-[16px] tracking-[1.2px] w-full" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="mb-0">If you blend in, you're invisible.</p>
        <p>We build brands people recognize and remember.</p>
      </div>
    </div>
  );
}

function Icon() {
  return (
    <div className="absolute left-[8px] size-[15px] top-[8.75px]" data-name="Icon">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 15 15">
        <g id="Icon">
          <g id="Vector">
            <path d="M3.125 7.5H11.875Z" fill="var(--fill-0, white)" />
            <path d="M3.125 7.5H11.875" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g id="Vector_2">
            <path d={svgPaths.pb698300} fill="var(--fill-0, white)" />
            <path d={svgPaths.pb698300} stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function DivW() {
  return (
    <div className="relative shrink-0 size-[32px]" data-name="Div [w-16]">
      <Icon />
    </div>
  );
}

function ServiceDesciption() {
  return (
    <a href="https://cal.com/verybadagency" target="_blank" rel="noopener noreferrer" className="content-stretch flex items-center relative shrink-0 w-full hover:opacity-80 transition-opacity" data-name="Service desciption">
      <div className="basis-0 flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal grow justify-center leading-[0] min-h-px min-w-px relative shrink-0 text-[14px] md:text-[16px] text-white" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[18px] md:leading-[20px]">Start Trust Deficiency Treatment</p>
      </div>
      <DivW />
    </a>
  );
}

function ServiceInfoWrapper() {
  return (
    <div className="basis-0 content-stretch flex flex-col grow items-center justify-between min-h-px min-w-px relative shrink-0 w-full" data-name="Service Info wrapper">
      <HeaderAndDescriptionWrapper />
      <ServiceDesciption />
    </div>
  );
}

function ServicesTile() {
  return (
    <div className="bg-black content-stretch flex flex-col gap-[12px] md:gap-[16px] h-[400px] md:h-[450px] items-center justify-center p-[8px] relative rounded-[13px] shrink-0 w-full max-w-[216px]" data-name="Services Tile">
      <div aria-hidden="true" className="absolute border border-[#2a2a2a] border-solid inset-0 pointer-events-none rounded-[13px]" />
      <div className="aspect-[1024/1024] basis-0 grow min-h-px min-w-px relative shrink-0" data-name="Service thumbnail">
        <img alt="" className="absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full rounded-md" src={imgServiceThumbnail} />
      </div>
      <ServiceInfoWrapper />
    </div>
  );
}

function HeaderAndSubheader1() {
  return (
    <div className="content-stretch flex flex-col font-light items-start justify-center relative shrink-0 text-nowrap text-white w-full" data-name="Header and subheader">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[20px] md:text-[24px]">
        <p className="leading-[28px] md:leading-[32px] text-nowrap">MotionMolly</p>
      </div>
      <div className="flex flex-col font-['Inconsolata:Light',sans-serif] justify-center relative shrink-0 text-[14px] md:text-[16px]" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[24px] md:leading-[32px] text-nowrap">[Motion Design]</p>
      </div>
    </div>
  );
}

function HeaderAndDescriptionWrapper1() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full" data-name="Header and description wrapper">
      <HeaderAndSubheader1 />
      <div className="flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal justify-center leading-[1.2] relative shrink-0 text-[#6a7282] text-[14px] md:text-[16px] tracking-[1.2px] w-full" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="mb-0">Attention is everything.</p>
        <p>We use motion to explain faster and hold focus.</p>
      </div>
    </div>
  );
}

function Icon1() {
  return (
    <div className="absolute left-[8px] size-[15px] top-[8.75px]" data-name="Icon">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 15 15">
        <g id="Icon">
          <g id="Vector">
            <path d="M3.125 7.5H11.875Z" fill="var(--fill-0, white)" />
            <path d="M3.125 7.5H11.875" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g id="Vector_2">
            <path d={svgPaths.pb698300} fill="var(--fill-0, white)" />
            <path d={svgPaths.pb698300} stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function DivW1() {
  return (
    <div className="relative shrink-0 size-[32px]" data-name="Div [w-16]">
      <Icon1 />
    </div>
  );
}

function Frame() {
  return (
    <a href="https://cal.com/verybadagency" target="_blank" rel="noopener noreferrer" className="content-stretch flex items-center relative shrink-0 w-full hover:opacity-80 transition-opacity">
      <div className="basis-0 flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal grow justify-center leading-[0] min-h-px min-w-px relative shrink-0 text-[14px] md:text-[16px] text-white" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[18px] md:leading-[20px]">Start Attention Deficit Design Treatment</p>
      </div>
      <DivW1 />
    </a>
  );
}

function ServiceInfoWrapper1() {
  return (
    <div className="basis-0 content-stretch flex flex-col grow items-center justify-between min-h-px min-w-px relative shrink-0 w-full" data-name="Service Info wrapper">
      <HeaderAndDescriptionWrapper1 />
      <Frame />
    </div>
  );
}

function ServicesTile1() {
  return (
    <div className="bg-black content-stretch flex flex-col gap-[12px] md:gap-[16px] h-[400px] md:h-[450px] items-center justify-center p-[8px] relative rounded-[13px] shrink-0 w-full max-w-[215px]" data-name="Services Tile">
      <div aria-hidden="true" className="absolute border border-[#2a2a2a] border-solid inset-0 pointer-events-none rounded-[13px]" />
      <div className="aspect-[340/340] basis-0 grow min-h-px min-w-px relative shrink-0" data-name="Service thumbnail">
        <img alt="" className="absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full rounded-md" src={imgServiceThumbnail1} />
      </div>
      <ServiceInfoWrapper1 />
    </div>
  );
}

function HeaderAndSubheader2() {
  return (
    <div className="content-stretch flex flex-col font-light items-start justify-center relative shrink-0 text-nowrap text-white w-full" data-name="Header and subheader">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[20px] md:text-[24px]">
        <p className="leading-[28px] md:leading-[32px] text-nowrap">{`3Drelanine `}</p>
      </div>
      <div className="flex flex-col font-['Inconsolata:Light',sans-serif] justify-center relative shrink-0 text-[14px] md:text-[16px]" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[24px] md:leading-[32px] text-nowrap">[3D Design]</p>
      </div>
    </div>
  );
}

function HeaderAndDescriptionWrapper2() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full" data-name="Header and description wrapper">
      <HeaderAndSubheader2 />
      <div className="flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal justify-center relative shrink-0 text-[#6a7282] text-[14px] md:text-[16px] tracking-[1.2px] w-full" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[1.2]">
          Flat visuals don't win.
          <br aria-hidden="true" />
          {` We add depth that creates impact.`}
        </p>
      </div>
    </div>
  );
}

function Icon2() {
  return (
    <div className="absolute left-[8px] size-[15px] top-[8.75px]" data-name="Icon">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 15 15">
        <g id="Icon">
          <g id="Vector">
            <path d="M3.125 7.5H11.875Z" fill="var(--fill-0, white)" />
            <path d="M3.125 7.5H11.875" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g id="Vector_2">
            <path d={svgPaths.pb698300} fill="var(--fill-0, white)" />
            <path d={svgPaths.pb698300} stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function DivW2() {
  return (
    <div className="relative shrink-0 size-[32px]" data-name="Div [w-16]">
      <Icon2 />
    </div>
  );
}

function Frame1() {
  return (
    <a href="https://cal.com/verybadagency" target="_blank" rel="noopener noreferrer" className="content-stretch flex items-center relative shrink-0 w-full hover:opacity-80 transition-opacity">
      <div className="basis-0 flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal grow justify-center leading-[0] min-h-px min-w-px relative shrink-0 text-[14px] md:text-[16px] text-white" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[18px] md:leading-[20px]">Start Dimensional Deficiency Treatment</p>
      </div>
      <DivW2 />
    </a>
  );
}

function ServiceInfoWrapper2() {
  return (
    <div className="basis-0 content-stretch flex flex-col grow items-center justify-between min-h-px min-w-px relative shrink-0 w-full" data-name="Service Info wrapper">
      <HeaderAndDescriptionWrapper2 />
      <Frame1 />
    </div>
  );
}

function ServicesTile2() {
  return (
    <div className="bg-black content-stretch flex flex-col gap-[12px] md:gap-[16px] h-[400px] md:h-[450px] items-center justify-center p-[8px] relative rounded-[13px] shrink-0 w-full max-w-[216px]" data-name="Services Tile">
      <div aria-hidden="true" className="absolute border border-[#2a2a2a] border-solid inset-0 pointer-events-none rounded-[13px]" />
      <div className="aspect-[1024/1024] basis-0 grow min-h-px min-w-px relative shrink-0" data-name="Service thumbnail">
        <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-md">
          <img alt="" className="absolute left-[-14.87%] max-w-none size-[129.74%] top-[-15.18%]" src={imgServiceThumbnail2} />
        </div>
      </div>
      <ServiceInfoWrapper2 />
    </div>
  );
}

function HeaderAndSubheader3() {
  return (
    <div className="content-stretch flex flex-col font-light items-start justify-center relative shrink-0 text-nowrap text-white w-full" data-name="Header and subheader">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[20px] md:text-[24px]">
        <p className="leading-[28px] md:leading-[32px] text-nowrap">BrandDose</p>
      </div>
      <div className="flex flex-col font-['Inconsolata:Light',sans-serif] justify-center relative shrink-0 text-[14px] md:text-[16px]" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[24px] md:leading-[32px] text-nowrap">[Brand Design]</p>
      </div>
    </div>
  );
}

function HeaderAndDescriptionWrapper3() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full" data-name="Header and description wrapper">
      <HeaderAndSubheader3 />
      <div className="flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal justify-center leading-[1.2] relative shrink-0 text-[#6a7282] text-[14px] md:text-[16px] tracking-[1.2px] w-full" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="mb-0">If you blend in, you're invisible.</p>
        <p>We build brands people recognize and remember.</p>
      </div>
    </div>
  );
}

function Icon3() {
  return (
    <div className="absolute left-[8px] size-[15px] top-[8.75px]" data-name="Icon">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 15 15">
        <g id="Icon">
          <g id="Vector">
            <path d="M3.125 7.5H11.875Z" fill="var(--fill-0, white)" />
            <path d="M3.125 7.5H11.875" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g id="Vector_2">
            <path d={svgPaths.pb698300} fill="var(--fill-0, white)" />
            <path d={svgPaths.pb698300} stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function DivW3() {
  return (
    <div className="relative shrink-0 size-[32px]" data-name="Div [w-16]">
      <Icon3 />
    </div>
  );
}

function Frame2() {
  return (
    <a href="https://cal.com/verybadagency" target="_blank" rel="noopener noreferrer" className="content-stretch flex items-center relative shrink-0 w-full hover:opacity-80 transition-opacity">
      <div className="basis-0 flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal grow justify-center leading-[0] min-h-px min-w-px relative shrink-0 text-[14px] md:text-[16px] text-white" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[18px] md:leading-[20px]">Start Trust Deficiency Treatment</p>
      </div>
      <DivW3 />
    </a>
  );
}

function ServiceInfoWrapper3() {
  return (
    <div className="basis-0 content-stretch flex flex-col grow items-center justify-between min-h-px min-w-px relative shrink-0 w-full" data-name="Service Info wrapper">
      <HeaderAndDescriptionWrapper3 />
      <Frame2 />
    </div>
  );
}

function ServicesTile3() {
  return (
    <div className="bg-black content-stretch flex flex-col gap-[12px] md:gap-[16px] h-[400px] md:h-[450px] items-center justify-center p-[8px] relative rounded-[13px] shrink-0 w-full max-w-[216px]" data-name="Services Tile">
      <div aria-hidden="true" className="absolute border border-[#2a2a2a] border-solid inset-0 pointer-events-none rounded-[13px]" />
      <div className="aspect-[1024/1024] basis-0 grow min-h-px min-w-px relative shrink-0" data-name="Service thumbnail">
        <img alt="" className="absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full rounded-md" src={imgServiceThumbnail3} />
      </div>
      <ServiceInfoWrapper3 />
    </div>
  );
}

function HeaderAndSubheader4() {
  return (
    <div className="content-stretch flex flex-col font-light items-start justify-center relative shrink-0 text-nowrap text-white w-full" data-name="Header and subheader">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[20px] md:text-[24px]">
        <p className="leading-[28px] md:leading-[32px] text-nowrap">Codeine</p>
      </div>
      <div className="flex flex-col font-['Inconsolata:Light',sans-serif] justify-center relative shrink-0 text-[14px] md:text-[16px]" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[24px] md:leading-[32px] text-nowrap">[Web development]</p>
      </div>
    </div>
  );
}

function HeaderAndDescriptionWrapper4() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full" data-name="Header and description wrapper">
      <HeaderAndSubheader4 />
      <div className="flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal justify-center relative shrink-0 text-[#6a7282] text-[14px] md:text-[16px] tracking-[1.2px] w-full" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[1.2]">Built with Webflow, Framer, or custom code — fast, stable, and made to scale.</p>
      </div>
    </div>
  );
}

function Icon4() {
  return (
    <div className="absolute left-[8px] size-[15px] top-[8.75px]" data-name="Icon">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 15 15">
        <g id="Icon">
          <g id="Vector">
            <path d="M3.125 7.5H11.875Z" fill="var(--fill-0, white)" />
            <path d="M3.125 7.5H11.875" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g id="Vector_2">
            <path d={svgPaths.pb698300} fill="var(--fill-0, white)" />
            <path d={svgPaths.pb698300} stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function DivW4() {
  return (
    <div className="relative shrink-0 size-[32px]" data-name="Div [w-16]">
      <Icon4 />
    </div>
  );
}

function Frame3() {
  return (
    <a href="https://cal.com/verybadagency" target="_blank" rel="noopener noreferrer" className="content-stretch flex items-center relative shrink-0 w-full hover:opacity-80 transition-opacity">
      <div className="basis-0 flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal grow justify-center leading-[0] min-h-px min-w-px relative shrink-0 text-[14px] md:text-[16px] text-white" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[18px] md:leading-[20px]">Start Performance Degeneration Treatment</p>
      </div>
      <DivW4 />
    </a>
  );
}

function ServiceInfoWrapper4() {
  return (
    <div className="basis-0 content-stretch flex flex-col grow items-center justify-between min-h-px min-w-px relative shrink-0 w-full" data-name="Service Info wrapper">
      <HeaderAndDescriptionWrapper4 />
      <Frame3 />
    </div>
  );
}

function ServicesTile4() {
  return (
    <div className="bg-black content-stretch flex flex-col gap-[12px] md:gap-[16px] h-[400px] md:h-[450px] items-center justify-center p-[8px] relative rounded-[13px] shrink-0 w-full max-w-[216px]" data-name="Services Tile">
      <div aria-hidden="true" className="absolute border border-[#2a2a2a] border-solid inset-0 pointer-events-none rounded-[13px]" />
      <div className="aspect-[1024/1024] basis-0 grow min-h-px min-w-px relative shrink-0" data-name="Service thumbnail">
        <img alt="" className="absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full rounded-md" src={imgServiceThumbnail4} />
      </div>
      <ServiceInfoWrapper4 />
    </div>
  );
}

export default function ServiceTilesWrappersMobile() {
  return (
    <div className="content-stretch flex gap-[16px] md:gap-[24px] items-center relative size-full" data-name="Service tiles wrappers">
      <ServicesTile />
      <ServicesTile1 />
      <ServicesTile2 />
      <ServicesTile3 />
      <ServicesTile4 />
    </div>
  );
}
