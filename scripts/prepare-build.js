const fs = require('fs');
const path = require('path');

const [jobId, platform, mcVersion, javaVer, overridePom] = process.argv.slice(2);
const baseDir = path.join('workspace', jobId);

const API_VERSIONS = {
  '1.21.11': '1.21.11-R0.1-SNAPSHOT',
  '26.1':    '26.1-R0.1-SNAPSHOT',
  '26.1.1':  '26.1.1-R0.1-SNAPSHOT',
  '26.1.2':  '26.1.2-R0.1-SNAPSHOT',
  '26.2':    '26.2-R0.1-SNAPSHOT',
  '26.3':    '26.3-R0.1-SNAPSHOT'
};

function findProjectRoot(dir) {
  const items = fs.readdirSync(dir);
  if (items.includes('pom.xml') || items.includes('build.gradle') || items.includes('build.gradle.kts') || items.includes('src')) {
    return dir;
  }
  for (const item of items) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) {
      const found = findProjectRoot(full);
      if (found) return found;
    }
  }
  return dir;
}

const projectDir = findProjectRoot(baseDir);
const apiVersion = API_VERSIONS[mcVersion] || `${mcVersion}-R0.1-SNAPSHOT`;
const hasGradle = fs.existsSync(path.join(projectDir, 'build.gradle')) || fs.existsSync(path.join(projectDir, 'build.gradle.kts'));
const hasPom = fs.existsSync(path.join(projectDir, 'pom.xml'));

if (!hasGradle && (!hasPom || overridePom === 'true')) {
  const isPaper = platform === 'paper';
  const repoXml = isPaper
    ? `<repository>
         <id>papermc</id>
         <url>https://repo.papermc.io/repository/maven-public/</url>
       </repository>`
    : `<repository>
         <id>spigot-repo</id>
         <url>https://hub.spigotmc.org/nexus/content/repositories/snapshots/</url>
       </repository>`;

  const depXml = isPaper
    ? `<dependency>
         <groupId>io.papermc.paper</groupId>
         <artifactId>paper-api</artifactId>
         <version>${apiVersion}</version>
         <scope>provided</scope>
       </dependency>`
    : `<dependency>
         <groupId>org.spigotmc</groupId>
         <artifactId>spigot-api</artifactId>
         <version>${apiVersion}</version>
         <scope>provided</scope>
       </dependency>`;

  const pom = `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    <groupId>com.autocompiler</groupId>
    <artifactId>Plugin-${jobId}</artifactId>
    <version>1.0.0</version>
    <packaging>jar</packaging>

    <properties>
        <maven.compiler.source>${javaVer}</maven.compiler.source>
        <maven.compiler.target>${javaVer}</maven.compiler.target>
        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    </properties>

    <repositories>
        ${repoXml}
    </repositories>

    <dependencies>
        ${depXml}
    </dependencies>
</project>`;

  fs.writeFileSync(path.join(projectDir, 'pom.xml'), pom);
}

fs.appendFileSync(process.env.GITHUB_OUTPUT, `project_dir=${projectDir}\n`);
