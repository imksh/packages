import { FaHome, FaUser, FaCog, FaSlidersH } from "react-icons/fa";
export const navigation = [
  {
    title: "Home",
    path: "/",
    icon: FaHome,
  },
  {
    title: "Account",
    icon: FaCog,
    children: [
      {
        title: "Profile",
        path: "/profile",
        icon: FaUser,
      },
      {
        title: "Settings",
        path: "/settings",
        icon: FaSlidersH,
      },
    ],
  },
];
