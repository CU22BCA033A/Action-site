import "server-only";
import { join } from "node:path";
import {
  Document,
  Font,
  Image,
  Page,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
  LinearGradient,
  Defs,
  Stop,
  renderToBuffer,
} from "@react-pdf/renderer";
import { formatPoints } from "@/lib/format";
import { brandEmblem, imageMap, rgba } from "./images";
import type { ExportModel, ExportPlayer, ExportTeam } from "./model";

const fontDir = join(process.cwd(), "src", "assets", "card");
let fontsReady = false;
function fonts() {
  if (fontsReady) return;
  Font.register({
    family: "Jakarta",
    fonts: [
      {
        src: join(fontDir, "plus-jakarta-sans-latin-600-normal.woff"),
        fontWeight: 600,
      },
      {
        src: join(fontDir, "plus-jakarta-sans-latin-800-normal.woff"),
        fontWeight: 800,
      },
    ],
  });
  Font.registerHyphenationCallback((w) => [w]);
  fontsReady = true;
}

const INK = "#0b0b12";
const MUTED = "#6b6b7b";
const LINE = "#e6e6ee";
const INDIGO = "#6d6ff2";
const VIOLET = "#8b5cf6";

const s = StyleSheet.create({
  page: {
    fontFamily: "Jakarta",
    fontWeight: 600,
    fontSize: 10,
    color: INK,
    backgroundColor: "#ffffff",
    paddingBottom: 44,
  },
  cover: {
    fontFamily: "Jakarta",
    fontWeight: 600,
    color: "#ffffff",
    backgroundColor: "#10102a",
    paddingBottom: 40,
  },
  band: {
    position: "relative",
    height: 150,
    paddingHorizontal: 36,
    paddingTop: 28,
    color: "#ffffff",
  },
  bandBg: { position: "absolute", top: 0, left: 0 },
  row: { flexDirection: "row", alignItems: "center" },
  th: {
    fontSize: 7.5,
    fontWeight: 800,
    letterSpacing: 1.2,
    color: MUTED,
    textTransform: "uppercase",
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: MUTED,
  },
  pill: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontSize: 7.5,
    fontWeight: 800,
  },
});

/** A full-width gradient band behind a header (react-pdf has no CSS gradients). */
function Gradient({
  from,
  to,
  width,
  height,
  id,
}: {
  from: string;
  to: string;
  width: number;
  height: number;
  id: string;
}) {
  return (
    <Svg width={width} height={height} style={s.bandBg}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width={width} height={height} fill={`url(#${id})`} />
    </Svg>
  );
}

function Footer({ name, emblem }: { name: string; emblem: string }) {
  return (
    <View style={s.footer} fixed>
      <View style={s.row}>
        <Image
          src={emblem}
          style={{ width: 12, height: 12, marginRight: 5, borderRadius: 3 }}
        />
        <Text>{name}</Text>
      </View>
      <Text
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </View>
  );
}

function Photo({
  src,
  name,
  size = 30,
}: {
  src: string | undefined;
  name: string;
  size?: number;
}) {
  if (src)
    return (
      <Image
        src={src}
        style={{
          width: size,
          height: size * 1.25,
          borderRadius: 5,
          objectFit: "cover",
        }}
      />
    );
  const initials = name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size * 1.25,
        borderRadius: 5,
        backgroundColor: "#ececf3",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: 9, fontWeight: 800, color: "#9a9aab" }}>
        {initials}
      </Text>
    </View>
  );
}

function TeamBadge({
  team,
  logo,
  size,
}: {
  team: ExportTeam;
  logo: string | undefined;
  size: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.22,
        backgroundColor: logo ? "#ffffff" : team.c1,
        borderWidth: 2,
        borderColor: "#ffffff",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {logo ? (
        <Image
          src={logo}
          style={{
            width: size * 0.78,
            height: size * 0.78,
            objectFit: "contain",
          }}
        />
      ) : (
        <Text
          style={{ color: "#ffffff", fontWeight: 800, fontSize: size * 0.3 }}
        >
          {team.shortName}
        </Text>
      )}
    </View>
  );
}

function SquadTable({
  squad,
  photos,
  unit,
  accent,
}: {
  squad: ExportPlayer[];
  photos: Map<string, string>;
  unit: string;
  accent: string;
}) {
  return (
    <View style={{ marginHorizontal: 36, marginTop: 18 }}>
      <View
        style={[
          s.row,
          { paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: LINE },
        ]}
      >
        <Text style={[s.th, { width: 34 }]}>No.</Text>
        <Text style={[s.th, { width: 40 }]}> </Text>
        <Text style={[s.th, { flex: 1 }]}>Player</Text>
        <Text style={[s.th, { width: 130 }]}>Role</Text>
        <Text
          style={[s.th, { width: 80, textAlign: "right" }]}
        >{`Price (${unit})`}</Text>
      </View>
      {squad.length === 0 ? (
        <Text style={{ marginTop: 14, color: MUTED }}>No players yet.</Text>
      ) : null}
      {squad.map((p, i) => (
        <View
          key={p.auctionPlayerId}
          wrap={false}
          style={[
            s.row,
            {
              paddingVertical: 5,
              borderBottomWidth: 1,
              borderBottomColor: LINE,
              backgroundColor: i % 2 ? "#fafafe" : "#ffffff",
            },
          ]}
        >
          <Text style={{ width: 34, color: MUTED, fontWeight: 800 }}>
            #{p.lotNo}
          </Text>
          <View style={{ width: 40 }}>
            <Photo
              src={p.photoPath ? photos.get(p.photoPath) : undefined}
              name={p.fullName}
              size={26}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: 800 }}>{p.fullName}</Text>
            {p.status === "retained" ? (
              <Text style={{ fontSize: 7.5, color: MUTED }}>Retained</Text>
            ) : null}
          </View>
          <Text style={{ width: 130, color: "#3a3a4a" }}>
            {p.role}
            {p.subRole ? ` · ${p.subRole}` : ""}
          </Text>
          <Text
            style={{
              width: 80,
              textAlign: "right",
              fontSize: 11.5,
              fontWeight: 800,
              color: accent,
            }}
          >
            {formatPoints(p.price)}
          </Text>
        </View>
      ))}
    </View>
  );
}

function TeamPage({
  m,
  team,
  logo,
  photos,
  emblem,
}: {
  m: ExportModel;
  team: ExportTeam;
  logo: string | undefined;
  photos: Map<string, string>;
  emblem: string;
}) {
  const W = 595.28;
  return (
    <Page size="A4" style={s.page}>
      <View style={s.band}>
        <Gradient
          from={team.c1}
          to={team.c2}
          width={W}
          height={150}
          id={`g-${team.id}`}
        />
        <Text
          style={{
            fontSize: 8,
            fontWeight: 800,
            letterSpacing: 2,
            opacity: 0.85,
            textTransform: "uppercase",
          }}
        >
          {m.auctionName}
        </Text>
        <View style={[s.row, { marginTop: 14 }]}>
          <TeamBadge team={team} logo={logo} size={64} />
          <View style={{ marginLeft: 16, flex: 1 }}>
            <Text style={{ fontSize: 24, fontWeight: 800 }}>{team.name}</Text>
            <Text
              style={{ marginTop: 3, fontSize: 10, opacity: 0.9 }}
            >{`Squad of ${team.squad.length}`}</Text>
          </View>
        </View>
      </View>
      <View style={[s.row, { marginHorizontal: 36, marginTop: -18 }]}>
        {[
          ["Points spent", formatPoints(team.spent)],
          ["Purse left", formatPoints(team.remaining)],
          ["Players", String(team.squad.length)],
        ].map(([k, v], i) => (
          <View
            key={k}
            style={{
              flex: 1,
              marginLeft: i ? 10 : 0,
              backgroundColor: "#ffffff",
              borderRadius: 10,
              borderWidth: 1,
              borderColor: LINE,
              paddingVertical: 9,
              paddingHorizontal: 12,
            }}
          >
            <Text style={s.th}>{k}</Text>
            <Text
              style={{
                marginTop: 3,
                fontSize: 16,
                fontWeight: 800,
                color: i === 1 ? "#16a34a" : INK,
              }}
            >
              {v}
            </Text>
          </View>
        ))}
      </View>
      <SquadTable
        squad={team.squad}
        photos={photos}
        unit={m.unit}
        accent={team.c1}
      />
      <Footer name={m.auctionName} emblem={emblem} />
    </Page>
  );
}

function Cover({
  m,
  logos,
  emblem,
  title,
}: {
  m: ExportModel;
  logos: Map<string, string>;
  emblem: string;
  title: string;
}) {
  return (
    <Page size="A4" style={s.cover}>
      <View style={{ padding: 48 }}>
        <View style={s.row}>
          <Image
            src={emblem}
            style={{ width: 40, height: 40, borderRadius: 9 }}
          />
          <Text
            style={{
              marginLeft: 10,
              fontSize: 9,
              fontWeight: 800,
              letterSpacing: 2.5,
              color: "#a5a6ff",
            }}
          >
            {title.toUpperCase()}
          </Text>
        </View>
        <Text
          style={{
            marginTop: 48,
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 2,
            color: "#3ee6c8",
          }}
        >
          {m.sportName.toUpperCase()}
        </Text>
        <Text
          style={{
            marginTop: 8,
            fontSize: 38,
            fontWeight: 800,
            lineHeight: 1.1,
          }}
        >
          {m.auctionName}
        </Text>
        <View
          style={{
            marginTop: 14,
            width: 90,
            height: 4,
            borderRadius: 2,
            backgroundColor: INDIGO,
          }}
        />
        <View style={[s.row, { marginTop: 28 }]}>
          {[
            ["Teams", String(m.teams.length)],
            ["Players sold", String(m.sold.length)],
            [`${m.unit} spent`, formatPoints(m.totals.spent)],
          ].map(([k, v], i) => (
            <View
              key={k}
              style={{
                flex: 1,
                marginLeft: i ? 10 : 0,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: "#2c2c4a",
                backgroundColor: "#14142a",
                padding: 14,
              }}
            >
              <Text style={{ fontSize: 22, fontWeight: 800 }}>{v}</Text>
              <Text
                style={{
                  marginTop: 4,
                  fontSize: 8,
                  fontWeight: 800,
                  letterSpacing: 1.2,
                  color: "#9a9ab8",
                  textTransform: "uppercase",
                }}
              >
                {k}
              </Text>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 22 }}>
          {m.teams.map((t) => (
            <View
              key={t.id}
              wrap={false}
              style={[
                s.row,
                {
                  marginTop: 6,
                  borderRadius: 10,
                  padding: 8,
                  backgroundColor: rgba(t.c1, 0.18),
                  borderLeftWidth: 4,
                  borderLeftColor: t.c1,
                },
              ]}
            >
              <TeamBadge
                team={t}
                logo={t.logoPath ? logos.get(t.logoPath) : undefined}
                size={30}
              />
              <Text
                style={{
                  marginLeft: 10,
                  flex: 1,
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                {t.name}
              </Text>
              <Text
                style={{ width: 80, fontSize: 9, color: "#c9c9de" }}
              >{`${t.squad.length} ${t.squad.length === 1 ? "player" : "players"}`}</Text>
              <Text
                style={{
                  width: 90,
                  textAlign: "right",
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >{`${formatPoints(t.spent)} ${m.unit}`}</Text>
            </View>
          ))}
        </View>
      </View>
    </Page>
  );
}

/** Every team's squad: a cover, then one page per team in its colours. */
export async function squadsPdf(m: ExportModel): Promise<Buffer> {
  fonts();
  const [logos, photos, emblem] = await Promise.all([
    imageMap(
      m.teams.map((t) => t.logoPath),
      200,
      200,
      "contain",
    ),
    imageMap(
      m.sold.map((p) => p.photoPath),
      96,
      120,
      "cover",
    ),
    brandEmblem(),
  ]);
  return renderToBuffer(
    <Document title={`${m.auctionName} squads`} author={m.auctionName}>
      <Cover m={m} logos={logos} emblem={emblem} title="Squads" />
      {m.teams.map((t) => (
        <TeamPage
          key={t.id}
          m={m}
          team={t}
          logo={t.logoPath ? logos.get(t.logoPath) : undefined}
          photos={photos}
          emblem={emblem}
        />
      ))}
    </Document>,
  );
}

/** One team's squad page on its own. */
export async function teamSquadPdf(
  m: ExportModel,
  team: ExportTeam,
): Promise<Buffer> {
  fonts();
  const [logos, photos, emblem] = await Promise.all([
    imageMap([team.logoPath], 200, 200, "contain"),
    imageMap(
      team.squad.map((p) => p.photoPath),
      96,
      120,
      "cover",
    ),
    brandEmblem(),
  ]);
  return renderToBuffer(
    <Document title={`${team.name} squad`} author={m.auctionName}>
      <TeamPage
        m={m}
        team={team}
        logo={team.logoPath ? logos.get(team.logoPath) : undefined}
        photos={photos}
        emblem={emblem}
      />
    </Document>,
  );
}

/** The sold list, most expensive first, with each buying team in its colour. */
export async function resultsPdf(m: ExportModel): Promise<Buffer> {
  fonts();
  const [logos, photos, emblem] = await Promise.all([
    imageMap(
      m.teams.map((t) => t.logoPath),
      120,
      120,
      "contain",
    ),
    imageMap(
      m.sold.map((p) => p.photoPath),
      96,
      120,
      "cover",
    ),
    brandEmblem(),
  ]);
  const team = new Map(m.teams.map((t) => [t.id, t]));
  const W = 595.28;
  return renderToBuffer(
    <Document title={`${m.auctionName} results`} author={m.auctionName}>
      <Page size="A4" style={s.page}>
        <View style={[s.band, { height: 128 }]}>
          <Gradient from={INDIGO} to={VIOLET} width={W} height={128} id="res" />
          <Text
            style={{
              fontSize: 8,
              fontWeight: 800,
              letterSpacing: 2,
              opacity: 0.85,
            }}
          >{`${m.sportName.toUpperCase()} · RESULTS`}</Text>
          <Text style={{ marginTop: 10, fontSize: 26, fontWeight: 800 }}>
            {m.auctionName}
          </Text>
          <Text
            style={{ marginTop: 6, fontSize: 10, opacity: 0.9 }}
          >{`${m.sold.length} players sold · ${formatPoints(m.totals.spent)} ${m.unit} spent · ${m.totals.unsold} unsold`}</Text>
        </View>
        <View style={{ marginHorizontal: 36, marginTop: 16 }}>
          <View
            style={[
              s.row,
              {
                paddingBottom: 6,
                borderBottomWidth: 1,
                borderBottomColor: LINE,
              },
            ]}
            fixed
          >
            <Text style={[s.th, { width: 34 }]}>No.</Text>
            <Text style={[s.th, { width: 38 }]}> </Text>
            <Text style={[s.th, { flex: 1 }]}>Player</Text>
            <Text style={[s.th, { width: 140 }]}>Team</Text>
            <Text
              style={[s.th, { width: 80, textAlign: "right" }]}
            >{`Price (${m.unit})`}</Text>
          </View>
          {m.sold.length === 0 ? (
            <Text style={{ marginTop: 14, color: MUTED }}>
              Nothing sold yet.
            </Text>
          ) : null}
          {m.sold.map((p, i) => {
            const t = p.teamId ? team.get(p.teamId) : undefined;
            return (
              <View
                key={p.auctionPlayerId}
                wrap={false}
                style={[
                  s.row,
                  {
                    paddingVertical: 5,
                    borderBottomWidth: 1,
                    borderBottomColor: LINE,
                    backgroundColor: i % 2 ? "#fafafe" : "#ffffff",
                  },
                ]}
              >
                <Text style={{ width: 34, color: MUTED, fontWeight: 800 }}>
                  #{p.lotNo}
                </Text>
                <View style={{ width: 38 }}>
                  <Photo
                    src={p.photoPath ? photos.get(p.photoPath) : undefined}
                    name={p.fullName}
                    size={24}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: 800 }}>
                    {p.fullName}
                  </Text>
                  <Text style={{ fontSize: 7.5, color: MUTED }}>
                    {p.role}
                    {p.status === "retained" ? " · Retained" : ""}
                  </Text>
                </View>
                <View style={[s.row, { width: 140 }]}>
                  {t ? (
                    <TeamBadge
                      team={t}
                      logo={t.logoPath ? logos.get(t.logoPath) : undefined}
                      size={18}
                    />
                  ) : null}
                  <Text
                    style={[
                      s.pill,
                      {
                        marginLeft: 6,
                        color: "#ffffff",
                        backgroundColor: t?.c1 ?? MUTED,
                      },
                    ]}
                  >
                    {t?.shortName ?? ""}
                  </Text>
                </View>
                <Text
                  style={{
                    width: 80,
                    textAlign: "right",
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: t?.c1 ?? INK,
                  }}
                >
                  {formatPoints(p.price)}
                </Text>
              </View>
            );
          })}
        </View>
        <Footer name={m.auctionName} emblem={emblem} />
      </Page>
    </Document>,
  );
}
