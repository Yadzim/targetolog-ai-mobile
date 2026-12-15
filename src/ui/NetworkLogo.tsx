import { useId } from "react";
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { useTheme } from "./theme";

/* The networks' own marks, drawn as the website draws them (packages/ui/src/components/netlogo.tsx): Meta's and
   ChatGPT's are their exact outlines, the others simplified. The logos belong to their owners. */
const DRAWN = new Set(["meta", "facebook", "instagram", "google", "youtube", "telegram", "yandex", "linkedin", "chatgpt"]);
export const hasLogo = (id: string) => DRAWN.has(id);

export function NetworkLogo({ id, size = 20 }: { id: string; size?: number }) {
  const { c } = useTheme();
  // A screen may draw Meta's mark twice: each gradient needs an id of its own.
  const grad = `nl${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const box = { width: size, height: size };
  switch (id) {
    case "meta":
      return (
        <Svg {...box} viewBox="-0.5 -0.5 25 25">
          <Defs>
            <LinearGradient id={grad} x1="0" y1="0.6" x2="1" y2="0.4">
              <Stop offset="0" stopColor="#0064E1" />
              <Stop offset="0.6" stopColor="#0073EE" />
              <Stop offset="1" stopColor="#0082FB" />
            </LinearGradient>
          </Defs>
          <Path
            fill={`url(#${grad})`}
            d="M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z"
          />
        </Svg>
      );
    case "facebook":
      return (
        <Svg {...box} viewBox="0 0 60 60">
          <Circle cx="30" cy="30" r="25" fill="#0866FF" />
          <Path d="M33.6 55V36.6h6.1l1.2-7.4h-7.3v-4.7c0-2.2 1-4 4.2-4h3.4v-6.4c-.7-.1-2.9-.4-5.3-.4-5.6 0-9.5 3.4-9.5 9.6v5.9h-6.5v7.4h6.5V55c2.4.4 4.8.4 7.2 0Z" fill="#fff" />
        </Svg>
      );
    case "instagram":
      return (
        <Svg {...box} viewBox="0 0 60 60">
          <Defs>
            <RadialGradient id={grad} cx="0.3" cy="1.05" r="1.25">
              <Stop offset="0.08" stopColor="#FFD54F" />
              <Stop offset="0.5" stopColor="#FF4F3E" />
              <Stop offset="1" stopColor="#C2369F" />
            </RadialGradient>
          </Defs>
          <Rect x="7" y="7" width="46" height="46" rx="13" fill={`url(#${grad})`} />
          <Rect x="17" y="17" width="26" height="26" rx="8" fill="none" stroke="#fff" strokeWidth="3.6" />
          <Circle cx="30" cy="30" r="6.2" fill="none" stroke="#fff" strokeWidth="3.6" />
          <Circle cx="37.6" cy="22.4" r="2.1" fill="#fff" />
        </Svg>
      );
    case "chatgpt":
      // One colour, as its owner draws it: it follows the theme's ink.
      return (
        <Svg {...box} viewBox="-1 -1 26 26">
          <Path
            fill={c.ink}
            d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"
          />
        </Svg>
      );
    case "google":
      return (
        <Svg {...box} viewBox="0 0 60 60">
          <Path d="M27 11c4-2 8 0 10 4l16 28c2 4 0 8-4 10s-8 0-10-4L23 20c-2-4 0-8 4-9Z" fill="#4285F4" />
          <Path d="M33 11c-4-2-8 0-10 4L7 43c-2 4 0 8 4 10 4 2 8 0 10-4l16-28c2-4 0-8-4-10Z" fill="#FBBC04" />
          <Circle cx="14" cy="45" r="9" fill="#34A853" />
        </Svg>
      );
    case "youtube":
      return (
        <Svg {...box} viewBox="0 0 60 60">
          <Rect x="5" y="14" width="50" height="32" rx="10" fill="#FF0033" />
          <Path d="m26 23 15 7-15 8Z" fill="#fff" />
        </Svg>
      );
    case "telegram":
      return (
        <Svg {...box} viewBox="0 0 60 60">
          <Circle cx="30" cy="30" r="25" fill="#28A8E9" />
          <Path d="m14 29 30-12c2-1 3 .4 2 3l-5 25c-.5 2-2 2.5-4 .8L30 40l-4 4c-1 1-2 1-2-1l1-9 16-14-20 13-7-2Z" fill="#fff" />
        </Svg>
      );
    case "yandex":
      return (
        <Svg {...box} viewBox="0 0 60 60">
          <Circle cx="30" cy="30" r="25" fill="#FC3F1D" />
          <Path fillRule="evenodd" d="M34 16h-5c-6.5 0-10.5 3.8-10.5 9.6 0 4.4 2.2 7.2 6 9L18 46h5.4l6.2-11H30v11h4Zm-4 15.2h-1.2c-3.6 0-5.6-2-5.6-5.6s2-5.6 5.6-5.6H30Z" fill="#fff" />
        </Svg>
      );
    case "linkedin":
      return (
        <Svg {...box} viewBox="0 0 60 60">
          <Rect x="7" y="7" width="46" height="46" rx="10" fill="#0A66C2" />
          <Rect x="15" y="25" width="6" height="19" rx="1" fill="#fff" />
          <Circle cx="18" cy="18" r="3.6" fill="#fff" />
          <Path d="M26 25h6v3c1.5-2.4 4-3.6 7-3.6 5 0 7 3.2 7 8.6v11h-6V34c0-3-1-4.6-3.4-4.6S32 31 32 34v10h-6Z" fill="#fff" />
        </Svg>
      );
    default:
      return (
        <Svg {...box} viewBox="0 0 60 60">
          <Rect x="7" y="7" width="46" height="46" rx="14" fill="#0F1B33" />
          <Path d="M30 15c1.4 8.2 6.8 13.6 15 15-8.2 1.4-13.6 6.8-15 15-1.4-8.2-6.8-13.6-15-15 8.2-1.4 13.6-6.8 15-15Z" fill="#fff" />
        </Svg>
      );
  }
}
