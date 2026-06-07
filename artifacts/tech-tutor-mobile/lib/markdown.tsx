import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface MarkdownProps {
  content: string;
  color: string;
  mutedColor: string;
  accentColor: string;
  fontSize: number;
}

function renderInline(
  text: string,
  keyBase: string,
  accentColor: string,
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(
        <Text key={`${keyBase}-b${i}`} style={styles.bold}>
          {token.slice(2, -2)}
        </Text>,
      );
    } else {
      nodes.push(
        <Text
          key={`${keyBase}-c${i}`}
          style={[styles.code, { color: accentColor }]}
        >
          {token.slice(1, -1)}
        </Text>,
      );
    }
    lastIndex = match.index + token.length;
    i += 1;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

/**
 * A small, dependency-free Markdown renderer covering the subset the tutor
 * emits: headings, bold, inline code, and ordered / unordered lists.
 */
export function Markdown({
  content,
  color,
  mutedColor,
  accentColor,
  fontSize,
}: MarkdownProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  const lineHeight = Math.round(fontSize * 1.5);

  lines.forEach((raw, index) => {
    const line = raw.trimEnd();
    const key = `md-${index}`;

    if (line.trim() === "") {
      blocks.push(<View key={key} style={{ height: fontSize * 0.5 }} />);
      return;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const sizes = [fontSize + 6, fontSize + 3, fontSize + 1];
      blocks.push(
        <Text
          key={key}
          style={[
            styles.heading,
            {
              color,
              fontSize: sizes[level - 1],
              lineHeight: Math.round(sizes[level - 1] * 1.4),
            },
          ]}
        >
          {renderInline(heading[2], key, accentColor)}
        </Text>,
      );
      return;
    }

    const ordered = /^(\d+)\.\s+(.*)$/.exec(line);
    if (ordered) {
      blocks.push(
        <View key={key} style={styles.listRow}>
          <Text
            style={[
              styles.listMarker,
              { color: accentColor, fontSize, lineHeight },
            ]}
          >
            {ordered[1]}.
          </Text>
          <Text style={[styles.listText, { color, fontSize, lineHeight }]}>
            {renderInline(ordered[2], key, accentColor)}
          </Text>
        </View>,
      );
      return;
    }

    const bullet = /^[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      blocks.push(
        <View key={key} style={styles.listRow}>
          <Text
            style={[
              styles.listMarker,
              { color: accentColor, fontSize, lineHeight },
            ]}
          >
            {"\u2022"}
          </Text>
          <Text style={[styles.listText, { color, fontSize, lineHeight }]}>
            {renderInline(bullet[1], key, accentColor)}
          </Text>
        </View>,
      );
      return;
    }

    blocks.push(
      <Text
        key={key}
        style={[styles.paragraph, { color, fontSize, lineHeight }]}
      >
        {renderInline(line, key, accentColor)}
      </Text>,
    );
  });

  return <View>{blocks}</View>;
}

const styles = StyleSheet.create({
  paragraph: {
    fontFamily: "Inter_400Regular",
  },
  heading: {
    fontFamily: "Inter_700Bold",
    marginTop: 4,
    marginBottom: 2,
  },
  bold: {
    fontFamily: "Inter_700Bold",
  },
  code: {
    fontFamily: "Inter_600SemiBold",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginVertical: 3,
  },
  listMarker: {
    fontFamily: "Inter_700Bold",
    marginRight: 8,
    minWidth: 22,
  },
  listText: {
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
});
