import svgPaths from "./svg-pb9t534qbe";
import imgImage1 from "figma:asset/711e61d44e932338af167edd8c4d9669879ab4ef.png";
import imgImage2 from "figma:asset/6947d8118dd3af92c52525f2da9775bdbe488930.png";
import imgImage3 from "figma:asset/1edcef03e74dd59ab3d0ba8d875755f4c3cef6ad.png";
import imgImage4 from "figma:asset/af4bdc5295997edc00d3ce69dedffb7de649a7e0.png";
import imgImage5 from "figma:asset/0b521c040cc0a9a4c957d75e73f9495a2f7a1496.png";

function Wrapper({ children }: React.PropsWithChildren<{}>) {
  return (
    <div style={{ fontVariationSettings: "'wdth' 100" }} className="flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal justify-center min-w-full relative shrink-0 text-[#6a7282] text-[16px] tracking-[1.2px] w-[min-content]">
      <p className="leading-[1.2]">{children}</p>
    </div>
  );
}
type Text1Props = {
  text: string;
};

function Text1({ text }: Text1Props) {
  return (
    <div className="content-stretch flex items-center relative shrink-0 w-full">
      <div className="basis-0 flex flex-col font-['Inconsolata:Regular',sans-serif] font-normal grow justify-center leading-[0] min-h-px min-w-px relative shrink-0 text-[16px] text-white" style={{ fontVariationSettings: "'wdth' 100" }}>
        <p className="leading-[20px]">{text}</p>
      </div>
      <DivW />
    </div>
  );
}

function DivW() {
  return (
    <div className="relative rounded-[3.35544e+07px] shrink-0 size-[32px]">
      <div aria-hidden="true" className="absolute border border-black border-solid inset-0 pointer-events-none rounded-[3.35544e+07px]" />
      <Icon />
    </div>
  );
}

function Icon() {
  return (
    <div className="absolute left-[8px] size-[15px] top-[8.75px]">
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
type TextProps = {
  text: string;
};

function Text({ text }: TextProps) {
  return (
    <div style={{ fontVariationSettings: "'wdth' 100" }} className="flex flex-col font-['Inconsolata:Light',sans-serif] justify-center relative shrink-0 text-[16px]">
      <p className="leading-[32px] text-nowrap">{text}</p>
    </div>
  );
}

function Frame6() {
  return (
    <div className="content-stretch flex font-light gap-[8px] items-center relative shrink-0 text-nowrap text-white">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[24px]">
        <p className="leading-[32px] text-nowrap">{`3Drelanine `}</p>
      </div>
      <Text text="[3D Design]" />
    </div>
  );
}

function Frame8() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full">
      <Frame6 />
      <Wrapper>Lorem ipsum dolor sit amet consectetur. Nulla ut morbi sit risus vivamus ipsum.</Wrapper>
    </div>
  );
}

function Frame() {
  return (
    <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
      <Frame8 />
    </div>
  );
}

function Frame1() {
  return (
    <div className="content-stretch flex flex-col h-[170px] items-center justify-between relative shrink-0 w-full">
      <Frame />
      <Text1 text="Start Dimensional Deficiency Treatment" />
    </div>
  );
}

function Frame2() {
  return (
    <div className="absolute content-stretch flex flex-col gap-[16px] items-center justify-center left-0 px-0 py-[8px] top-0 w-[262px]">
      <div className="relative shrink-0 size-[170px]" data-name="image 1">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <img alt="" className="absolute left-[-14.87%] max-w-none size-[129.74%] top-[-15.18%]" src={imgImage1} />
        </div>
      </div>
      <Frame1 />
    </div>
  );
}

function Frame10() {
  return (
    <div className="content-stretch flex font-light gap-[8px] items-center relative shrink-0 text-nowrap text-white">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[24px]">
        <p className="leading-[32px] text-nowrap">MotionMolly</p>
      </div>
      <Text text="[Motion Design]" />
    </div>
  );
}

function Frame11() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full">
      <Frame10 />
      <Wrapper>Lorem ipsum dolor sit amet consectetur. Nulla ut morbi sit risus vivamus ipsum.</Wrapper>
    </div>
  );
}

function Frame3() {
  return (
    <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
      <Frame11 />
    </div>
  );
}

function Frame4() {
  return (
    <div className="content-stretch flex flex-col h-[170px] items-center justify-between relative shrink-0 w-full">
      <Frame3 />
      <Text1 text="Start Attention Deficit Design Treatment" />
    </div>
  );
}

function Frame12() {
  return (
    <div className="absolute content-stretch flex flex-col gap-[16px] items-center justify-center left-[315px] px-0 py-[8px] top-0 w-[262px]">
      <div className="relative shrink-0 size-[170px]" data-name="image 2">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <img alt="" className="absolute left-[-14.75%] max-w-none size-[130%] top-[-15.02%]" src={imgImage2} />
        </div>
      </div>
      <Frame4 />
    </div>
  );
}

function Frame13() {
  return (
    <div className="content-stretch flex font-light gap-[8px] items-center relative shrink-0 text-nowrap text-white">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[24px]">
        <p className="leading-[32px] text-nowrap">UXstassy</p>
      </div>
      <Text text="[UX/UI Design]" />
    </div>
  );
}

function Frame14() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full">
      <Frame13 />
      <Wrapper>Lorem ipsum dolor sit amet consectetur. Nulla ut morbi sit risus vivamus ipsum.</Wrapper>
    </div>
  );
}

function Frame5() {
  return (
    <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
      <Frame14 />
    </div>
  );
}

function Frame15() {
  return (
    <div className="content-stretch flex flex-col h-[170px] items-center justify-between relative shrink-0 w-full">
      <Frame5 />
      <Text1 text="Start Interface Anxiety Treatment" />
    </div>
  );
}

function Frame16() {
  return (
    <div className="absolute content-stretch flex flex-col gap-[16px] items-center justify-center left-[630px] px-0 py-[8px] top-0 w-[262px]">
      <div className="relative shrink-0 size-[170px]" data-name="image 2">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <img alt="" className="absolute left-[-1.32%] max-w-none size-[103.15%] top-[-1.8%]" src={imgImage3} />
        </div>
      </div>
      <Frame15 />
    </div>
  );
}

function Frame17() {
  return (
    <div className="content-stretch flex font-light gap-[8px] items-center relative shrink-0 text-nowrap text-white">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[24px]">
        <p className="leading-[32px] text-nowrap">BrandDose</p>
      </div>
      <Text text="[Brand Design]" />
    </div>
  );
}

function Frame18() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full">
      <Frame17 />
      <Wrapper>Lorem ipsum dolor sit amet consectetur. Nulla ut morbi sit risus vivamus ipsum.</Wrapper>
    </div>
  );
}

function Frame19() {
  return (
    <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
      <Frame18 />
    </div>
  );
}

function Frame20() {
  return (
    <div className="content-stretch flex flex-col h-[170px] items-center justify-between relative shrink-0 w-full">
      <Frame19 />
      <Text1 text="Start Trust Deficiency Treatment" />
    </div>
  );
}

function Frame7() {
  return (
    <div className="absolute content-stretch flex flex-col gap-[16px] items-center justify-center left-[945px] px-0 py-[8px] top-0 w-[262px]">
      <div className="relative shrink-0 size-[170px]" data-name="image 2">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <img alt="" className="absolute left-[-4.86%] max-w-none size-[109.98%] top-[-5.18%]" src={imgImage4} />
        </div>
      </div>
      <Frame20 />
    </div>
  );
}

function Frame21() {
  return (
    <div className="content-stretch flex font-light gap-[8px] items-center relative shrink-0 text-nowrap text-white">
      <div className="flex flex-col font-['Albert_Sans:Light',sans-serif] justify-center relative shrink-0 text-[24px]">
        <p className="leading-[32px] text-nowrap">Webdevelopment</p>
      </div>
      <Text text="Brand Design" />
    </div>
  );
}

function Frame22() {
  return (
    <div className="content-stretch flex flex-col gap-[5px] items-start leading-[0] relative shrink-0 w-full">
      <Frame21 />
      <Wrapper>Lorem ipsum dolor sit amet consectetur. Nulla ut morbi sit risus vivamus ipsum.</Wrapper>
    </div>
  );
}

function Frame23() {
  return (
    <div className="content-stretch flex flex-col items-start relative shrink-0 w-full">
      <Frame22 />
    </div>
  );
}

function Frame24() {
  return (
    <div className="content-stretch flex flex-col h-[170px] items-center justify-between relative shrink-0 w-full">
      <Frame23 />
      <Text1 text="Start Performance Degeneration Treatment" />
    </div>
  );
}

function Frame9() {
  return (
    <div className="absolute content-stretch flex flex-col gap-[16px] items-center justify-center left-[1260px] px-0 py-[8px] top-0 w-[262px]">
      <div className="relative shrink-0 size-[170px]" data-name="image 2">
        <img alt="" className="absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full" src={imgImage5} />
      </div>
      <Frame24 />
    </div>
  );
}

export default function Frame25() {
  return (
    <div className="relative size-full">
      <Frame2 />
      <Frame12 />
      <Frame16 />
      <Frame7 />
      <Frame9 />
    </div>
  );
}