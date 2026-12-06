import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatYearMonth, joinParts } from "../utils/format";

// The same CV as ResumeDocument.jsx, drawn with @react-pdf/renderer so it becomes a real PDF file.
// react-pdf has its own building blocks (Document, Page, View, Text) instead of HTML tags,
// and its own styles (StyleSheet below) instead of our CSS classes.
// Helvetica is built into every PDF reader, so no font files are needed, and the text
// stays real text that job-site CV scanners can read.

const styles = StyleSheet.create({
  page: { paddingVertical: 40, paddingHorizontal: 48, fontFamily: "Helvetica", fontSize: 10, lineHeight: 1.4, color: "#111111" },
  name: { fontFamily: "Helvetica-Bold", fontSize: 20, lineHeight: 1.2 },
  contact: { marginTop: 6, color: "#555555" },
  sectionTitle: { marginTop: 14, marginBottom: 4, paddingBottom: 2, fontFamily: "Helvetica-Bold", fontSize: 11, borderBottomWidth: 1, borderBottomColor: "#111111" },
  itemRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  itemTitle: { fontFamily: "Helvetica-Bold" },
  itemSide: { color: "#555555" },
  bulletRow: { flexDirection: "row", marginTop: 2, paddingLeft: 6 },
  bulletDot: { width: 10 },
  bulletText: { flex: 1 },
  skillLine: { marginTop: 2 },
  skillName: { fontFamily: "Helvetica-Bold" },
});

function dateRange(start, end) {
  if (!start) {
    return "";
  }
  return formatYearMonth(start) + " – " + formatYearMonth(end);
}

function BulletList({ bullets }) {
  if (!bullets || bullets.length === 0) {
    return null;
  }
  return (
    <View>
      {bullets.map(function (bullet, index) {
        return (
          <View style={styles.bulletRow} key={index}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>{bullet}</Text>
          </View>
        );
      })}
    </View>
  );
}

function ItemRow({ title, side }) {
  return (
    <View style={styles.itemRow} wrap={false}>
      <Text style={styles.itemTitle}>{title}</Text>
      <Text style={styles.itemSide}>{side}</Text>
    </View>
  );
}

export default function ResumePdf({ content }) {
  const header = content.header || {};
  let name = header.name;
  if (!name) {
    name = "CV";
  }
  const experiences = content.experiences || [];
  const projects = content.projects || [];
  const education = content.education || [];
  const skillGroups = content.skillGroups || [];
  const extraSections = content.extraSections || [];

  return (
    <Document title={name + " CV"} author={name}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.contact}>{joinParts([header.email, header.phoneNumber, header.linkedIn, header.github])}</Text>

        {experiences.length > 0 && <Text style={styles.sectionTitle}>Experience</Text>}
        {experiences.map(function (experience, index) {
          return (
            <View key={index}>
              <ItemRow title={joinParts([experience.jobTitle, experience.companyName], ", ")} side={dateRange(experience.startDate, experience.endDate)} />
              <BulletList bullets={experience.bullets} />
            </View>
          );
        })}

        {projects.length > 0 && <Text style={styles.sectionTitle}>Projects</Text>}
        {projects.map(function (project, index) {
          return (
            <View key={index}>
              <ItemRow title={project.title} side={joinParts(project.technologies || [])} />
              <BulletList bullets={project.bullets} />
            </View>
          );
        })}

        {education.length > 0 && <Text style={styles.sectionTitle}>Education</Text>}
        {education.map(function (school, index) {
          return <ItemRow key={index} title={joinParts([school.degree, school.university], ", ")} side={dateRange(school.startDate, school.endDate)} />;
        })}

        {skillGroups.length > 0 && <Text style={styles.sectionTitle}>Skills</Text>}
        {skillGroups.map(function (group, index) {
          return (
            <Text key={index} style={styles.skillLine}>
              <Text style={styles.skillName}>{group.category}: </Text>
              {(group.items || []).join(", ")}
            </Text>
          );
        })}

        {extraSections.map(function (section, index) {
          return (
            <View key={index}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <BulletList bullets={section.items} />
            </View>
          );
        })}
      </Page>
    </Document>
  );
}
