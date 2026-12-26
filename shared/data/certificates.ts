export interface Certificate {
  id: string;
  issue_date: string;
  title: string;
  issuer: string;
  year: string;
  url: string;
  featured?: boolean;
}

const c = (
  id: string,
  issue_date: string,
  title: string,
  slug: string,
  issuer = "BTI",
  featured = false,
): Certificate => ({
  id,
  issue_date,
  title,
  issuer,
  year: issue_date.slice(0, 4),
  url: `/certs/${slug}.webp`,
  ...(featured ? { featured: true } : {}),
});

export const CERTIFICATES: readonly Certificate[] = [
  c("e5e674e706e1", "2025-05-26", "Frontend Developer (React)", "frontend-react", "HackerRank", true),
  c("BTI276", "2024-09-07", "Software Engineering I", "swe-i", "BTI", true),
  c("BTI273", "2024-09-07", "Java Programming I", "java-i", "BTI", true),
  c("BTI270", "2024-06-01", "Internet Programming II", "html-ii"),
  c("BTI272", "2024-06-01", "Computer Graphic II", "computer-graphic-ii"),
  c("BTI269", "2024-05-04", "Visual Basic Programming II", "vb-ii"),
  c("BTI264", "2024-05-04", "Information System Analysis & Design I", "isad-i"),
  c("BTI255", "2023-11-23", "Data Communication II", "data-com-ii"),
  c("BTI265", "2023-10-06", "Computer Graphic I", "computer-graphic-i"),
  c("BTI262", "2023-10-06", "Visual Basic Programming I", "vb-i"),
  c("BTI268", "2023-08-04", "Computer Network II", "computer-network-ii"),
  c("BTI257", "2023-08-04", "Data Structures & Algorithms II", "dsa-ii", "BTI", true),
  c("1105ab0d17cf", "2023-07-14", "CSS (Basic)", "css-basic", "HackerRank", true),
  c("BTI261", "2023-04-22", "Computer Network I", "computer-network-i"),
  c("BTI285", "2022-12-31", "Project Management", "project-mgmt-i"),
  c("BTI258", "2022-12-30", "C++ Programming II", "cpp-ii"),
];
