export const DEMO_MARKER = "demo: fictional listing";

export const WORKSPACE_TYPES = [
  "Shared coworking desks",
  "Private offices",
  "Startup hubs",
  "Quiet workspaces",
  "Premium business lounges",
];

export const WORKSPACE_IMAGES = {
  "Shared coworking desks": "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85",
  "Private offices": "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=85",
  "Startup hubs": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=85",
  "Quiet workspaces": "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85",
  "Premium business lounges": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=85",
};

// These files are checked into public/demo-workspaces so demo cards and detail
// pages do not depend on the image CDN being available at runtime.
export const DEMO_SPACE_IMAGES = {
  "West Lake Greenhouse Co-work": ["/demo-workspaces/01.jpg", "/demo-workspaces/29.jpg"],
  "Binjiang Signal Studio": ["/demo-workspaces/07.jpg", "/demo-workspaces/20.jpg"],
  "Jing'an Foundry Offices": ["/demo-workspaces/06.jpg", "/demo-workspaces/28.jpg"],
  "Pudong Skyline Work Club": ["/demo-workspaces/08.jpg", "/demo-workspaces/21.jpg"],
  "Canal Light Commons": ["/demo-workspaces/03.jpg", "/demo-workspaces/32.jpg"],
  "Tea Field Quiet Rooms": ["/demo-workspaces/04.jpg", "/demo-workspaces/22.jpg"],
  "Qiantang Foundry": ["/demo-workspaces/19.jpg", "/demo-workspaces/30.jpg"],
  "Moss Courtyard Suites": ["/demo-workspaces/15.jpg", "/demo-workspaces/23.jpg"],
  "Westward Gold Lounge": ["/demo-workspaces/18.jpg", "/demo-workspaces/36.jpg"],
  "Jade Bridge Workroom": ["/demo-workspaces/10.jpg", "/demo-workspaces/24.jpg"],
  "Stillhouse Focus Studio": ["/demo-workspaces/14.jpg", "/demo-workspaces/38.jpg"],
  "Pudong Launchpad": ["/demo-workspaces/05.jpg", "/demo-workspaces/34.jpg"],
  "Paper Lantern Offices": ["/demo-workspaces/11.jpg", "/demo-workspaces/27.jpg"],
  "Bundline Business Salon": ["/demo-workspaces/02.jpg", "/demo-workspaces/35.jpg"],
  "North Courtyard Desks": ["/demo-workspaces/12.jpg", "/demo-workspaces/26.jpg"],
  "Quiet Pine Study": ["/demo-workspaces/09.jpg", "/demo-workspaces/37.jpg"],
  "Orbit Startup Commons": ["/demo-workspaces/17.jpg", "/demo-workspaces/31.jpg"],
  "Hutong House Offices": ["/demo-workspaces/16.jpg", "/demo-workspaces/25.jpg"],
  "Capital View Club": ["/demo-workspaces/13.jpg", "/demo-workspaces/33.jpg"],
};

export const CITY_DISCOVERY = [
  { name: "Hangzhou", image: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=85", imagePosition: "center 50%" },
  { name: "Shanghai", image: "https://images.unsplash.com/photo-1547981609-4b6bfe67ca0b?auto=format&fit=crop&w=1200&q=85", imagePosition: "center 45%" },
  { name: "Beijing", image: "https://images.unsplash.com/photo-1508804185872-d7badad00f7d?auto=format&fit=crop&w=1200&q=85", imagePosition: "center 45%" },
];

export function isDemoSpace(space) {
  return (space.amenities || "").toLowerCase().includes(DEMO_MARKER);
}

export function getSpaceImage(space) {
  if (isDemoSpace(space) && DEMO_SPACE_IMAGES[space.title]) return DEMO_SPACE_IMAGES[space.title][0];
  return WORKSPACE_IMAGES[getWorkspaceType(space)] || WORKSPACE_IMAGES["Shared coworking desks"];
}

export function getSpaceGallery(space) {
  if (isDemoSpace(space) && DEMO_SPACE_IMAGES[space.title]) return DEMO_SPACE_IMAGES[space.title];
  return [getSpaceImage(space)];
}

export function getWorkspaceType(space) {
  const match = (space.amenities || "").match(/(?:^|,\s*)type:\s*([^,]+)/i);
  return match ? match[1].trim() : "";
}

export function getDisplayAmenities(space) {
  return (space.amenities || "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item && !/^demo:/i.test(item) && !/^type:/i.test(item));
}
