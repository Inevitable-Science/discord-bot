import { EmbedBuilder, MessageFlags } from "discord.js";
import { ChainId, Command, DaoResponseZ, TokenResponseZ, TreasuryResponseZ } from "../utils/types";
import { DAOS, MAP_TOKEN_KEY_TYPE, MAPPED_PROJECT_ENDPOINTS, MAPPED_TOKENS } from "../utils/config";
import { ENV } from "../utils/env";
import { etherscanLink } from "../utils/utils";


const mappedOptions = DAOS.map(dao => {
  return {
    name: dao,
    value: dao.toLowerCase()
  }
});

const treasuryChart: Command = {
  name: "links",
  description: "Get verified links for each DAO.",
  options: [
    {
      name: "dao",
      description: "DAO for which you would like to fetch the historical treasury & asset chart for.",
      type: 3,
      required: true,
      choices: mappedOptions,
    },
  ],
  async execute(interaction, options, member, client) {
    const passedDao = options.getString("dao");
    const daoName = DAOS.find(e => e.toLowerCase() === passedDao?.toLowerCase())?.toLowerCase();
    if (!interaction || !daoName) return;

    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const tokenName = MAPPED_TOKENS[daoName as MAP_TOKEN_KEY_TYPE];
      const projectEndpoint = MAPPED_PROJECT_ENDPOINTS[daoName as MAP_TOKEN_KEY_TYPE];

      const [daoResponse, treasuryResponse, tokenResponse] = await Promise.all([
        await fetch(`${ENV.ANALYTICS_API_URL}/analytics/dao/${daoName}`),
        await fetch(`${ENV.ANALYTICS_API_URL}/analytics/treasury/${daoName}`),
        await fetch(`${ENV.ANALYTICS_API_URL}/analytics/token/${tokenName}`)
      ]); 

      if (!daoResponse.ok) throw new Error();
      const [daoData, treasuryData, tokenData] = await Promise.all([
        await daoResponse.json(),
        await treasuryResponse.json(),
        await tokenResponse.json()
      ]);

      const dao = DaoResponseZ.parse(daoData);
      const parsedTreasury = TreasuryResponseZ.safeParse(treasuryData);
      const parsedToken = TokenResponseZ.safeParse(tokenData);

      const treasury = parsedTreasury.data;
      const token = parsedToken.data;
      const socials = dao.socials;

      const website = socials.site?.match("^(?:https?:\/\/)?([^\/]+)")?.[1];
      const linkedIn = socials.linkedIn?.match("^(?:https?:\/\/)?(?:www\.)?(.+)")?.[1];

      console.log(linkedIn);
      const fields = [
        website && {
          name: "Website",
          value: `[${website}](${socials.site})`,
          inline: false,
        },
        socials.x && {
          name: "X (Twitter)",
          value: `[@${socials.x}](https://x.com/${socials.x})`,
          inline: false,
        },
        projectEndpoint && {
          name: "Project Page",
          value: `[inevitable.science${projectEndpoint}](https://inev-v5.vercel.app${projectEndpoint})`
        },
        socials.discord && {
          name: "Discord",
          value: socials.discord,
          inline: false,
        },
        linkedIn && {
          name: "LinkedIn",
          value: `[${linkedIn}](${socials.linkedIn})`,
          inline: false,
        },
        token?.selectedToken.address && token?.selectedToken.name && {
          name: `${token?.selectedToken.name} Token Address`,
          value: `[${dao.nativeToken.address}](${etherscanLink(token?.selectedToken.address, { type: "token", chainId: token?.selectedToken.chainId as ChainId })})`,
          inline: false,
        },
        treasury?.treasury.address && {
          name: "Treasury Address",
          value: `[${treasury?.treasury.ensName || treasury?.treasury.address}](${etherscanLink(treasury?.treasury.address, { type: "address", chainId: treasury?.treasury.chainId as ChainId })})`,
          inline: false
        },
      ].filter(Boolean);

      const embed = new EmbedBuilder()
        .setTitle(`${dao.name} — Official Links`)
        .setDescription(
          fields.length > 0
            ? "Here are the verified and publicly available links for this DAO."
            : "No official links are currently listed for this DAO."
        )
        .setThumbnail(dao.logo)
        .setColor('#828282')
        .addFields(fields as any)
        .setFooter({
          text: "Links provided for informational purposes only",
        });

      await interaction.editReply({
        embeds: [embed]
      });

    } catch (error) {
      console.error("Error generating chart:", error);
      await interaction.editReply({
        content: `Failed to generate chart`
      });
    }
  }
};

export default treasuryChart;
